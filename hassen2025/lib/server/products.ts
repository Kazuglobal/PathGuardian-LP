import "server-only";

import { existsSync } from "node:fs";
import { join } from "node:path";

import { Prisma, LanguageCode, VoiceScenario } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { FALLBACK_LANGUAGE, preferredLanguages } from "@/lib/language";
import type { Locale } from "@/app/i18n/settings";
import { tokenize } from "@/lib/server/tokenize";

const FALLBACK_AUDIO_SRC = "/audio/fallback-sample.wav";

const PRODUCT_IMAGE_EXTENSIONS = ["webp", "avif", "jpg", "jpeg", "png"];
const PRODUCT_IMAGE_DIR = join(process.cwd(), "public", "images", "products");
const PRODUCT_PLACEHOLDER_IMAGE_SRC = "/images/placeholder-product.svg";

type TranslationFields = {
  languageCode: LanguageCode;
  name: string;
  shortDescription: string;
  tastingNotes: Prisma.JsonValue | null;
  foodPairings: Prisma.JsonValue | null;
  heroImageAlt: string | null;
  suggestedServingTemp: string | null;
};

type VoiceFileFields = {
  languageCode: LanguageCode;
  scenario: VoiceScenario;
  storageKey: string;
  transcript: string | null;
};

export type ProductImage = {
  src: string;
  alt: string;
};

function resolveProductImageSrc(slug: string): string {
  for (const extension of PRODUCT_IMAGE_EXTENSIONS) {
    const candidate = join(PRODUCT_IMAGE_DIR, `${slug}.${extension}`);
    if (existsSync(candidate)) {
      return `/images/products/${slug}.${extension}`;
    }
  }
  return PRODUCT_PLACEHOLDER_IMAGE_SRC;
}

export function buildProductHeroImage(
  slug: string,
  alt: string,
): ProductImage {
  return {
    src: resolveProductImageSrc(slug),
    alt,
  };
}

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  heroImage: ProductImage;
};

type TranslationContent = Omit<TranslationFields, "languageCode">;

export type ProductDetail = ProductSummary &
  Omit<TranslationContent, "shortDescription" | "heroImageAlt" | "suggestedServingTemp"> & {
    shortDescription: string;
    tastingNotes: string[];
    foodPairings: string[];
    voiceFiles: VoiceFileFields[];
    suggestedServingTemp: string | null;
  };

export type ProductSearchResult = ProductSummary & {
  matchScore: number;
  matchedKeywords: string[];
  tastingNotes: string[];
  foodPairings: string[];
  reason?: string;
};

export async function getPublishedProducts(locale: Locale) {
  const languages = preferredLanguages(locale);

  try {
    const products = await prisma.product.findMany({
      where: { isPublished: true },
      include: {
        translations: {
          where: { languageCode: { in: languages } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (products.length === 0) {
      return getFallbackProducts(languages);
    }

    return products
      .map((product) => {
        const translation = pickTranslation(product.translations, languages);

        if (!translation) {
          return null;
        }

        const heroImage = buildProductHeroImage(
          product.slug,
          translation.heroImageAlt ?? translation.name,
        );

        return {
          id: product.id,
          slug: product.slug,
          name: translation.name,
          shortDescription: translation.shortDescription,
          heroImage,
        } satisfies ProductSummary;
      })
      .filter((product): product is ProductSummary => Boolean(product));
  } catch (error) {
    console.warn(
      "[products] Falling back to static products after Prisma error.",
      error,
    );
    return getFallbackProducts(languages);
  }
}

export async function getProductBySlug(locale: Locale, slug: string) {
  const languages = preferredLanguages(locale);

  try {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        translations: {
          where: { languageCode: { in: languages } },
        },
        voiceFiles: {
          where: {
            languageCode: { in: languages },
          },
          orderBy: [
            { languageCode: "asc" },
            { scenario: "asc" },
          ],
        },
      },
    });

    if (!product) {
      return getFallbackProductDetail(slug, languages);
    }

    const translation =
      pickTranslation(product.translations, languages) ??
      pickTranslation(product.translations, [FALLBACK_LANGUAGE]);

    if (!translation) {
      return null;
    }

    const heroImage = buildProductHeroImage(
      product.slug,
      translation.heroImageAlt ?? translation.name,
    );

    return {
      id: product.id,
      slug: product.slug,
      heroImage,
      name: translation.name,
      shortDescription: translation.shortDescription,
      tastingNotes: toStringArray(translation.tastingNotes),
      foodPairings: toStringArray(translation.foodPairings),
      suggestedServingTemp: translation.suggestedServingTemp ?? null,
      voiceFiles: product.voiceFiles,
    } satisfies ProductDetail;
  } catch (error) {
    console.warn(
      `[products] Falling back to static product for slug "${slug}" after Prisma error.`,
      error,
    );
    return getFallbackProductDetail(slug, languages);
  }
}

function pickTranslation(
  translations: TranslationFields[],
  languages: LanguageCode[],
) {
  if (!translations.length) {
    return null;
  }

  for (const language of languages) {
    const found = translations.find(
      (translation) => translation.languageCode === language,
    );
    if (found) {
      return found;
    }
  }

  return translations[0] ?? null;
}

function toStringArray(value: Prisma.JsonValue | null): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }

  return [];
}

function getFallbackProducts(languages: LanguageCode[]): ProductSummary[] {
  return FALLBACK_PRODUCTS.map((product) => {
    const translation = pickTranslation(product.translations, languages);
    if (!translation) {
      return null;
    }

    const heroImage = buildProductHeroImage(
      product.slug,
      translation.heroImageAlt ?? translation.name,
    );

    return {
      id: product.id,
      slug: product.slug,
      name: translation.name,
      shortDescription: translation.shortDescription,
      heroImage,
    } satisfies ProductSummary;
  }).filter((product): product is ProductSummary => Boolean(product));
}

function getFallbackProductDetail(
  slug: string,
  languages: LanguageCode[],
): ProductDetail | null {
  const product = FALLBACK_PRODUCTS.find((item) => item.slug === slug);
  if (!product) {
    return null;
  }

  const translation =
    pickTranslation(product.translations, languages) ??
    pickTranslation(product.translations, [FALLBACK_LANGUAGE]);

  if (!translation) {
    return null;
  }

  const voiceFiles =
    product.voiceFiles?.filter((file) =>
      languages.includes(file.languageCode),
    ) ?? [];

  const heroImage = buildProductHeroImage(
    product.slug,
    translation.heroImageAlt ?? translation.name,
  );

  return {
    id: product.id,
    slug: product.slug,
    heroImage,
    name: translation.name,
    shortDescription: translation.shortDescription,
    tastingNotes: toStringArray(translation.tastingNotes),
    foodPairings: toStringArray(translation.foodPairings),
    suggestedServingTemp: translation.suggestedServingTemp ?? null,
    voiceFiles,
  };
}

type FallbackProduct = {
  id: string;
  slug: string;
  translations: TranslationFields[];
  voiceFiles?: VoiceFileFields[];
};

function createVoiceFiles(nameJa: string, nameEn: string): VoiceFileFields[] {
  return [
    {
      languageCode: LanguageCode.JA,
      scenario: VoiceScenario.OVERVIEW,
      storageKey: FALLBACK_AUDIO_SRC,
      transcript: `仮音声: ${nameJa} の紹介です。正式な音源が準備でき次第差し替えます。`,
    },
    {
      languageCode: LanguageCode.EN,
      scenario: VoiceScenario.OVERVIEW,
      storageKey: FALLBACK_AUDIO_SRC,
      transcript: `Placeholder overview audio for ${nameEn}. Replace once live data returns.`,
    },
  ];
}

export function getFallbackProductDetails(
  languages: LanguageCode[],
): ProductDetail[] {
  const results: ProductDetail[] = [];

  for (const product of FALLBACK_PRODUCTS) {
    const translation =
      pickTranslation(product.translations, languages) ??
      pickTranslation(product.translations, [FALLBACK_LANGUAGE]);

    if (!translation) {
      continue;
    }

    const voiceFiles =
      product.voiceFiles?.filter((file) =>
        languages.includes(file.languageCode),
      ) ?? [];

    const heroImage = buildProductHeroImage(
      product.slug,
      translation.heroImageAlt ?? translation.name,
    );

    results.push({
      id: product.id,
      slug: product.slug,
      heroImage,
      name: translation.name,
      shortDescription: translation.shortDescription,
      tastingNotes: toStringArray(translation.tastingNotes),
      foodPairings: toStringArray(translation.foodPairings),
      suggestedServingTemp: translation.suggestedServingTemp ?? null,
      voiceFiles,
    });
  }

  return results;
}

export async function searchProducts(
  locale: Locale,
  query: string,
  limit = 6,
): Promise<ProductSearchResult[]> {
  const normalizedQuery = query.trim();
  const languages = preferredLanguages(locale);
  const tokens = tokenize(normalizedQuery);
  const products = await fetchDetailedProducts(languages);

  if (!normalizedQuery) {
    return products.slice(0, limit).map((product) => ({
      id: product.id,
      slug: product.slug,
      heroImage: product.heroImage,
      name: product.name,
      shortDescription: product.shortDescription,
      matchScore: 0,
      matchedKeywords: [],
      tastingNotes: product.tastingNotes,
      foodPairings: product.foodPairings,
    }));
  }

  const queryLower = normalizedQuery.toLowerCase();

  const scored = products
    .map((product) => {
      const corpus = buildSearchCorpus(product);
      let score = 0;
      const matched = new Set<string>();

      if (corpus.includes(queryLower)) {
        score += 25;
        matched.add(normalizedQuery);
      }

      for (const token of tokens) {
        if (corpus.includes(token)) {
          score += 10;
          matched.add(token);
        }
        if (product.name.toLowerCase().includes(token)) {
          score += 6;
        }
        if (product.shortDescription.toLowerCase().includes(token)) {
          score += 4;
        }
      }

      const thematic = applySearchThematics(queryLower, corpus);
      score += thematic.score;
      thematic.labels.forEach((label) => matched.add(label));

      return {
        product,
        matchScore: score,
        matchedKeywords: Array.from(matched).slice(0, 5),
        reason:
          thematic.labels.length > 0
            ? thematic.labels.join("・")
            : undefined,
      };
    })
    .filter((item) => item.matchScore > 0);

  if (scored.length === 0) {
    return products.slice(0, limit).map((product) => ({
      id: product.id,
      slug: product.slug,
      heroImage: product.heroImage,
      name: product.name,
      shortDescription: product.shortDescription,
      matchScore: 0,
      matchedKeywords: [],
      tastingNotes: product.tastingNotes,
      foodPairings: product.foodPairings,
    }));
  }

  return scored
    .sort((a, b) => b.matchScore - a.matchScore || a.product.name.localeCompare(b.product.name))
    .slice(0, limit)
    .map(({ product, matchScore, matchedKeywords, reason }) => ({
      id: product.id,
      slug: product.slug,
      heroImage: product.heroImage,
      name: product.name,
      shortDescription: product.shortDescription,
      matchScore,
      matchedKeywords,
      tastingNotes: product.tastingNotes,
      foodPairings: product.foodPairings,
      reason,
    }));
}

function buildSearchCorpus(product: ProductDetail): string {
  return [
    product.slug,
    product.name,
    product.shortDescription,
    product.tastingNotes.join(" "),
    product.foodPairings.join(" "),
    product.suggestedServingTemp ?? "",
  ]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

const SEARCH_THEMATIC_RULES: {
  query: string[];
  product: string[];
  weight: number;
  label: string;
}[] = [
  {
    query: ["辛口", "辛い", "dry", "超辛"],
    product: ["辛口", "超辛", "dry"],
    weight: 12,
    label: "辛口",
  },
  {
    query: ["甘口", "甘い", "甘み", "sweet"],
    product: ["甘口", "甘み", "甘い", "sweet"],
    weight: 12,
    label: "甘口",
  },
  {
    query: ["夏", "暑い", "summer", "涼しい"],
    product: ["夏", "夏向け", "summer", "natsu"],
    weight: 10,
    label: "夏限定",
  },
  {
    query: ["冬", "新春", "正月", "new year", "祝"],
    product: ["新春", "祝酒", "冬"],
    weight: 8,
    label: "新春限定",
  },
  {
    query: ["にごり", "濁り", "sparkling", "活性", "シュワ", "泡"],
    product: ["にごり", "活性", "sparkling", "doburock", "泡"],
    weight: 10,
    label: "活性にごり",
  },
  {
    query: ["フルーティ", "香り", "アロマ", "aroma", "華やか"],
    product: ["フルーティ", "香り", "アロマ", "華やか"],
    weight: 6,
    label: "香り華やか",
  },
  {
    query: ["コク", "旨味", "リッチ", "芳醇", "rich"],
    product: ["芳醇", "旨み", "旨味", "rich"],
    weight: 6,
    label: "コクあり",
  },
];

function applySearchThematics(queryLower: string, productCorpus: string): {
  score: number;
  labels: string[];
} {
  let score = 0;
  const labels: string[] = [];

  for (const rule of SEARCH_THEMATIC_RULES) {
    const queryHit = rule.query.some((token) => queryLower.includes(token));
    if (!queryHit) {
      continue;
    }
    const productHit = rule.product.some((token) => productCorpus.includes(token));
    if (!productHit) {
      continue;
    }
    score += rule.weight;
    labels.push(rule.label);
  }

  return { score, labels };
}

async function fetchDetailedProducts(
  languages: LanguageCode[],
): Promise<ProductDetail[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { isPublished: true },
      include: {
        translations: true,
      },
    });

    const details: ProductDetail[] = [];
    for (const product of rows) {
      const translation =
        pickTranslation(product.translations, languages) ??
        pickTranslation(product.translations, [FALLBACK_LANGUAGE]);

      if (!translation) {
        continue;
      }

      const heroImage = buildProductHeroImage(
        product.slug,
        translation.heroImageAlt ?? translation.name,
      );

      details.push({
        id: product.id,
        slug: product.slug,
        heroImage,
        name: translation.name,
        shortDescription: translation.shortDescription,
        tastingNotes: toStringArray(translation.tastingNotes),
        foodPairings: toStringArray(translation.foodPairings),
        suggestedServingTemp: translation.suggestedServingTemp ?? null,
        voiceFiles: [] as VoiceFileFields[],
      });
    }

    return mergeWithFallback(details, languages);
  } catch (error) {
    console.warn("[products] Falling back to static product search data.", error);
    return getFallbackProductDetails(languages);
  }
}

function mergeWithFallback(
  primary: ProductDetail[],
  languages: LanguageCode[],
): ProductDetail[] {
  const map = new Map(primary.map((item) => [item.slug, item]));
  for (const fallback of getFallbackProductDetails(languages)) {
    if (!map.has(fallback.slug)) {
      map.set(fallback.slug, fallback);
    }
  }
  return Array.from(map.values());
}

const FALLBACK_PRODUCTS: FallbackProduct[] = [
  {
    id: "fallback-isaribi",
    slug: "mutsu-hassen-isaribi-tokubetsu-junmai-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 ISARIBI 特別純米生原酒",
        shortDescription: "白桃やハーブを思わせる香りに、潮風のようなミネラル感が寄り添う夏季限定の一本。",
        tastingNotes: ["白桃", "シトラス", "海風のミネラル"],
        foodPairings: ["塩焼きの青魚", "レモンを添えたカルパッチョ"],
        heroImageAlt: "陸奥八仙 ISARIBI 特別純米生原酒のボトル",
        suggestedServingTemp: "よく冷やして8〜10℃。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen ISARIBI Tokubetsu Junmai Nama",
        shortDescription: "Juicy stone-fruit aroma meets a touch of sea breeze salinity for a refreshing summer junmai.",
        tastingNotes: ["White peach", "Citrus zest", "Sea breeze minerality"],
        foodPairings: ["Grilled mackerel with lemon", "Citrus-marinated sashimi"],
        heroImageAlt: "Bottle of Mutsu Hassen ISARIBI Tokubetsu Junmai Nama",
        suggestedServingTemp: "Serve well chilled around 8–10 °C.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 ISARIBI 特別純米生原酒",
      "Mutsu Hassen ISARIBI Tokubetsu Junmai Nama",
    ),
  },
  {
    id: "fallback-aka-label",
    slug: "mutsu-hassen-aka-label-tokubetsu-junmai-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 赤ラベル 特別純米生原酒",
        shortDescription: "完熟リンゴとベリーの甘やかな香り、柔らかな旨みとほどよい酸が楽しめる人気ラベル。",
        tastingNotes: ["完熟リンゴ", "赤いベリー", "みずみずしい酸"],
        foodPairings: ["炙りホタテ", "クリームチーズと生ハム"],
        heroImageAlt: "陸奥八仙 赤ラベル 特別純米生原酒のボトル",
        suggestedServingTemp: "冷酒〜常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Aka Label Tokubetsu Junmai Nama",
        shortDescription: "Plush apple and berry aromatics with a soft palate and lively acidity make this crowd favorite.",
        tastingNotes: ["Red apple", "Berries", "Fresh acidity"],
        foodPairings: ["Seared scallops", "Prosciutto with cream cheese"],
        heroImageAlt: "Bottle of Mutsu Hassen Aka Label Tokubetsu Junmai Nama",
        suggestedServingTemp: "Enjoy chilled or at cool room temperature.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 赤ラベル 特別純米生原酒",
      "Mutsu Hassen Aka Label Tokubetsu Junmai Nama",
    ),
  },
  {
    id: "fallback-otokoyama-superdry",
    slug: "mutsu-otokoyama-chokkara-ura-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥男山 超辛純米 裏男山 生原酒",
        shortDescription: "キレ味の良い超辛口タイプ。裏ラベルならではの透明感ある旨辛が魅力。",
        tastingNotes: ["シャープな辛味", "クリアな旨み", "軽快な余韻"],
        foodPairings: ["天ぷら盛り合わせ", "塩唐揚げ"],
        heroImageAlt: "陸奥男山 超辛純米 裏男山 生原酒のボトル",
        suggestedServingTemp: "冷酒〜常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Otokoyama Ultra Dry Junmai Ura Nama",
        shortDescription: "A razor-sharp, extra-dry expression with crystalline umami and a brisk finish.",
        tastingNotes: ["Sharp dryness", "Clean umami", "Light finish"],
        foodPairings: ["Tempura selection", "Lightly salted kara-age"],
        heroImageAlt: "Bottle of Mutsu Otokoyama Ultra Dry Junmai Ura Nama",
        suggestedServingTemp: "Serve chilled or slightly cool.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥男山 超辛純米 裏男山 生原酒",
      "Mutsu Otokoyama Ultra Dry Junmai Ura Nama",
    ),
  },
  {
    id: "fallback-urara",
    slug: "mutsu-hassen-urara-label",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 URARAラベル",
        shortDescription: "フルーティな香りと滑らかな口当たりが特徴の春ラベル。食中酒としても万能。",
        tastingNotes: ["白い花", "上品な甘み", "柔らかな口当たり"],
        foodPairings: ["春野菜の天ぷら", "白身魚のムニエル"],
        heroImageAlt: "陸奥八仙 URARAラベルのボトル",
        suggestedServingTemp: "冷酒〜常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen URARA Label",
        shortDescription: "A spring release with floral aromatics and a silky texture, perfect as a versatile food pairing sake.",
        tastingNotes: ["White blossom", "Elegant sweetness", "Silky palate"],
        foodPairings: ["Spring vegetable tempura", "Sautéed white fish"],
        heroImageAlt: "Bottle of Mutsu Hassen URARA Label",
        suggestedServingTemp: "Serve chilled or slightly cool.",
      },
    ],
    voiceFiles: createVoiceFiles("陸奥八仙 URARAラベル", "Mutsu Hassen URARA Label"),
  },
  {
    id: "fallback-hojun-chokkara",
    slug: "mutsu-hassen-hojun-chokkara-junmai-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 芳醇超辛純米生原酒",
        shortDescription: "芳醇な旨みと超辛口のキレを兼ね備えた人気シリーズの生原酒版。",
        tastingNotes: ["熟した果実", "厚みのある旨み", "ドライなフィニッシュ"],
        foodPairings: ["牛たたき", "醤油ベースの煮物"],
        heroImageAlt: "陸奥八仙 芳醇超辛純米生原酒のボトル",
        suggestedServingTemp: "冷酒〜常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Hojun Chokkara Junmai Nama",
        shortDescription: "Rich umami layers balanced by an ultra-dry finish for bold cuisine.",
        tastingNotes: ["Ripe fruit", "Layered umami", "Dry finish"],
        foodPairings: ["Seared beef tataki", "Soy-braised dishes"],
        heroImageAlt: "Bottle of Mutsu Hassen Hojun Chokkara Junmai Nama",
        suggestedServingTemp: "Enjoy chilled or at room temperature.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 芳醇超辛純米生原酒",
      "Mutsu Hassen Hojun Chokkara Junmai Nama",
    ),
  },
  {
    id: "fallback-shinshun",
    slug: "mutsu-hassen-shinshun-iwai-junmai-ginjo-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 新春祝酒 純米吟醸生原酒",
        shortDescription: "新年を祝う限定酒。華やかな吟醸香と瑞々しい旨みが広がる生原酒。",
        tastingNotes: ["白桃", "ハーブ", "軽快な甘み"],
        foodPairings: ["おせち料理", "鯛の塩焼き"],
        heroImageAlt: "陸奥八仙 新春祝酒 純米吟醸生原酒のボトル",
        suggestedServingTemp: "よく冷やして8〜10℃。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Shinshun Celebration Junmai Ginjo Nama",
        shortDescription: "A New Year seasonal release with vibrant ginjo aromatics and juicy sweetness.",
        tastingNotes: ["Peach", "Herbal lift", "Lively sweetness"],
        foodPairings: ["Osechi dishes", "Salt-grilled sea bream"],
        heroImageAlt: "Bottle of Mutsu Hassen Shinshun Celebration Junmai Ginjo Nama",
        suggestedServingTemp: "Serve well chilled at 8–10 °C.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 新春祝酒 純米吟醸生原酒",
      "Mutsu Hassen Shinshun Celebration Junmai Ginjo Nama",
    ),
  },
  {
    id: "fallback-hojun-chokkara-hiire",
    slug: "mutsu-hassen-hojun-chokkara-junmai-hiire",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 芳醇超辛純米火入",
        shortDescription: "生原酒の風味を残しつつ、火入で安定感とキレを高めた通年タイプ。",
        tastingNotes: ["熟したメロン", "穏やかな旨み", "シャープな後味"],
        foodPairings: ["焼き鳥（塩）", "牡蠣フライ"],
        heroImageAlt: "陸奥八仙 芳醇超辛純米火入のボトル",
        suggestedServingTemp: "冷酒〜ぬる燗。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Hojun Chokkara Junmai Hi-ire",
        shortDescription: "Pasteurized version delivering rich umami with extra precision and stability.",
        tastingNotes: ["Ripe melon", "Rounded umami", "Clean finish"],
        foodPairings: ["Salted yakitori", "Fried oysters"],
        heroImageAlt: "Bottle of Mutsu Hassen Hojun Chokkara Junmai Hi-ire",
        suggestedServingTemp: "Serve chilled or gently warmed.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 芳醇超辛純米火入",
      "Mutsu Hassen Hojun Chokkara Junmai Hi-ire",
    ),
  },
  {
    id: "fallback-natsu-ginjo",
    slug: "mutsu-hassen-natsu-ginjo",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 夏吟醸",
        shortDescription: "爽やかな香りとさらりとした喉越しが夏に嬉しい限定吟醸。",
        tastingNotes: ["ライチ", "ラムネ", "すっきりした余韻"],
        foodPairings: ["冷やし中華", "夏野菜のグリル"],
        heroImageAlt: "陸奥八仙 夏吟醸のボトル",
        suggestedServingTemp: "よく冷やして6〜8℃。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Natsu Ginjo",
        shortDescription: "A breezy summer ginjo with lychee aromatics and a crisp, refreshing finish.",
        tastingNotes: ["Lychee", "Ramune soda", "Clean finish"],
        foodPairings: ["Chilled noodle dishes", "Grilled summer vegetables"],
        heroImageAlt: "Bottle of Mutsu Hassen Natsu Ginjo",
        suggestedServingTemp: "Serve well chilled at 6–8 °C.",
      },
    ],
    voiceFiles: createVoiceFiles("陸奥八仙 夏吟醸", "Mutsu Hassen Natsu Ginjo"),
  },
  {
    id: "fallback-natsu-doburokku",
    slug: "mutsu-hassen-natsu-doburokku",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 夏どぶろっく（活性にごり生原酒）",
        shortDescription: "シュワっとしたガス感が楽しい活性にごり酒。甘酸っぱさとコクが共存。",
        tastingNotes: ["乳酸の爽やかさ", "米由来の甘み", "微発泡"],
        foodPairings: ["スパイシーな唐揚げ", "ヨーグルト風味のデザート"],
        heroImageAlt: "陸奥八仙 夏どぶろっくのボトル",
        suggestedServingTemp: "冷蔵のままよく振ってから。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Natsu Doburock Sparkling Nigori",
        shortDescription: "A lightly sparkling nigori with lactic freshness and creamy rice sweetness.",
        tastingNotes: ["Lactic freshness", "Creamy rice sweetness", "Gentle fizz"],
        foodPairings: ["Spicy fried chicken", "Yogurt-based desserts"],
        heroImageAlt: "Bottle of Mutsu Hassen Natsu Doburock",
        suggestedServingTemp: "Keep refrigerated and gently agitate before pouring.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 夏どぶろっく（活性にごり生原酒）",
      "Mutsu Hassen Natsu Doburock Sparkling Nigori",
    ),
  },
  {
    id: "fallback-v1116",
    slug: "mutsu-hassen-v1116",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "V1116",
        shortDescription: "白ワイン酵母を用いた軽やかな酸味と果実感が特徴の限定仕込み。",
        tastingNotes: ["白ぶどう", "爽やかな酸", "軽快なボディ"],
        foodPairings: ["シーフードサラダ", "カプレーゼ"],
        heroImageAlt: "V1116のボトル",
        suggestedServingTemp: "よく冷やして8℃前後。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "V1116",
        shortDescription: "Crafted with white wine yeast for bright acidity and a crisp, fruit-driven profile.",
        tastingNotes: ["White grape", "Lively acidity", "Light body"],
        foodPairings: ["Seafood salad", "Caprese salad"],
        heroImageAlt: "Bottle of V1116 sake",
        suggestedServingTemp: "Serve well chilled around 8 °C.",
      },
    ],
    voiceFiles: createVoiceFiles("V1116", "V1116"),
  },
  {
    id: "fallback-midori-label",
    slug: "mutsu-hassen-midori-label-tokubetsu-junmai",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 緑ラベル 特別純米",
        shortDescription: "メロンやハーブの香りと、食事に寄り添う柔らかな旨みが魅力。",
        tastingNotes: ["青リンゴ", "メロン", "柔らかな旨み"],
        foodPairings: ["白身魚の塩焼き", "山菜の天ぷら"],
        heroImageAlt: "陸奥八仙 緑ラベル 特別純米のボトル",
        suggestedServingTemp: "冷酒〜常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Midori Label Tokubetsu Junmai",
        shortDescription: "Melon and herbal aromatics with a gentle mid-palate, ideal for everyday pairings.",
        tastingNotes: ["Green apple", "Melon", "Soft umami"],
        foodPairings: ["Salt-grilled white fish", "Mountain vegetable tempura"],
        heroImageAlt: "Bottle of Mutsu Hassen Midori Label Tokubetsu Junmai",
        suggestedServingTemp: "Serve chilled or at room temperature.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 緑ラベル 特別純米",
      "Mutsu Hassen Midori Label Tokubetsu Junmai",
    ),
  },
  {
    id: "fallback-orange-label",
    slug: "mutsu-hassen-orange-label-junmai-ginjo-hiyaoroshi",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 オレンジラベル 純米吟醸 ひやおろし",
        shortDescription: "秋上がりした落ち着いた香味。ふくらみのある旨みと滑らかな余韻が特徴。",
        tastingNotes: ["熟した洋梨", "穏やかな旨み", "丸みのある余韻"],
        foodPairings: ["秋刀魚の塩焼き", "きのこのバターソテー"],
        heroImageAlt: "陸奥八仙 オレンジラベル 純米吟醸 ひやおろしのボトル",
        suggestedServingTemp: "冷やまたは常温。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Orange Label Junmai Ginjo Hiyaoroshi",
        shortDescription: "Autumn hiyaoroshi release with mellow pear notes and a rounded, silky finish.",
        tastingNotes: ["Ripe pear", "Soft umami", "Rounded finish"],
        foodPairings: ["Salt-grilled pacific saury", "Butter sautéed mushrooms"],
        heroImageAlt: "Bottle of Mutsu Hassen Orange Label Junmai Ginjo Hiyaoroshi",
        suggestedServingTemp: "Enjoy chilled or at room temperature.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 オレンジラベル 純米吟醸 ひやおろし",
      "Mutsu Hassen Orange Label Junmai Ginjo Hiyaoroshi",
    ),
  },
  {
    id: "fallback-otokoyama-nouveau",
    slug: "mutsu-otokoyama-classic-nouveau",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥男山 クラシックヌーヴォー（生原酒）",
        shortDescription: "しぼりたてならではのフレッシュな香味。クラシックシリーズの限定ヌーヴォー。",
        tastingNotes: ["新鮮な米の香り", "ピチピチとしたガス感", "ドライな余韻"],
        foodPairings: ["鶏の塩焼き", "枝豆"],
        heroImageAlt: "陸奥男山 クラシックヌーヴォー 生原酒のボトル",
        suggestedServingTemp: "冷酒。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Otokoyama Classic Nouveau (Nama)",
        shortDescription: "Freshly pressed nama sake with lively CO₂ and a brisk, classic profile.",
        tastingNotes: ["Fresh rice", "Gentle spritz", "Dry finish"],
        foodPairings: ["Salt-grilled chicken", "Edamame"],
        heroImageAlt: "Bottle of Mutsu Otokoyama Classic Nouveau Nama",
        suggestedServingTemp: "Serve well chilled.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥男山 クラシックヌーヴォー（生原酒）",
      "Mutsu Otokoyama Classic Nouveau (Nama)",
    ),
  },
  {
    id: "fallback-nouveau-chokugumi",
    slug: "mutsu-hassen-nouveau-chokugumi",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 ヌーヴォー直汲み 特別純米生原酒",
        shortDescription: "槽口から直汲みした鮮度抜群のヌーヴォー。瑞々しい旨みと心地よいガス感。",
        tastingNotes: ["青リンゴ", "フレッシュな旨み", "微発泡"],
        foodPairings: ["カキのポン酢", "レモンを添えた唐揚げ"],
        heroImageAlt: "陸奥八仙 ヌーヴォー直汲み 特別純米生原酒のボトル",
        suggestedServingTemp: "冷酒。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Nouveau Chokugumi Tokubetsu Junmai Nama",
        shortDescription: "Directly bottled from the press for maximum freshness, featuring crisp fruit and a lively spritz.",
        tastingNotes: ["Green apple", "Fresh umami", "Light effervescence"],
        foodPairings: ["Oysters with ponzu", "Lemon fried chicken"],
        heroImageAlt: "Bottle of Mutsu Hassen Nouveau Chokugumi Tokubetsu Junmai Nama",
        suggestedServingTemp: "Serve well chilled.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 ヌーヴォー直汲み 特別純米生原酒",
      "Mutsu Hassen Nouveau Chokugumi Tokubetsu Junmai Nama",
    ),
  },
  {
    id: "fallback-nouveau-origarami",
    slug: "mutsu-hassen-nouveau-origarami",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 ヌーヴォーおりがらみ 特別純米生原酒",
        shortDescription: "おりがらみならではの柔らかな旨みとコク。フレッシュさと厚みを同時に楽しめる一本。",
        tastingNotes: ["米の甘み", "クリーミーなテクスチャー", "心地よい酸"],
        foodPairings: ["クリーム系パスタ", "カマンベールチーズ"],
        heroImageAlt: "陸奥八仙 ヌーヴォーおりがらみ 特別純米生原酒のボトル",
        suggestedServingTemp: "冷酒。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Nouveau Origatami Tokubetsu Junmai Nama",
        shortDescription: "A lightly cloudy release with creamy texture, gentle sweetness, and youthful freshness.",
        tastingNotes: ["Rice sweetness", "Creamy texture", "Refreshing acidity"],
        foodPairings: ["Cream-based pasta", "Camembert cheese"],
        heroImageAlt: "Bottle of Mutsu Hassen Nouveau Origatami Tokubetsu Junmai Nama",
        suggestedServingTemp: "Serve well chilled.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 ヌーヴォーおりがらみ 特別純米生原酒",
      "Mutsu Hassen Nouveau Origatami Tokubetsu Junmai Nama",
    ),
  },
  {
    id: "fallback-silver-label",
    slug: "mutsu-hassen-silver-label-ginjo-nama",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "陸奥八仙 シルバーラベル 吟醸生原酒",
        shortDescription: "柑橘を思わせる香りと軽快なガス感。クリーンでスタイリッシュな生吟醸。",
        tastingNotes: ["グレープフルーツ", "爽快なガス感", "ドライな後味"],
        foodPairings: ["カルパッチョ", "フレッシュチーズ"],
        heroImageAlt: "陸奥八仙 シルバーラベル 吟醸生原酒のボトル",
        suggestedServingTemp: "冷酒。",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Mutsu Hassen Silver Label Ginjo Nama",
        shortDescription: "Citrus-driven ginjo with a spritzy lift and clean, modern finish.",
        tastingNotes: ["Grapefruit", "Zesty spritz", "Dry finish"],
        foodPairings: ["Seafood carpaccio", "Fresh cheese"],
        heroImageAlt: "Bottle of Mutsu Hassen Silver Label Ginjo Nama",
        suggestedServingTemp: "Serve well chilled.",
      },
    ],
    voiceFiles: createVoiceFiles(
      "陸奥八仙 シルバーラベル 吟醸生原酒",
      "Mutsu Hassen Silver Label Ginjo Nama",
    ),
  },
];
