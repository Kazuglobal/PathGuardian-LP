import "server-only";

import { Prisma, LanguageCode, VoiceScenario } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { FALLBACK_LANGUAGE, preferredLanguages } from "@/lib/language";
import type { Locale } from "@/app/i18n/settings";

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

export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
};

type TranslationContent = Omit<TranslationFields, "languageCode">;

export type ProductDetail = ProductSummary &
  Omit<TranslationContent, "shortDescription"> & {
    shortDescription: string;
    tastingNotes: string[];
    foodPairings: string[];
    voiceFiles: VoiceFileFields[];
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

        return {
          id: product.id,
          slug: product.slug,
          name: translation.name,
          shortDescription: translation.shortDescription,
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

    return {
      id: product.id,
      slug: product.slug,
      name: translation.name,
      shortDescription: translation.shortDescription,
      tastingNotes: toStringArray(translation.tastingNotes),
      foodPairings: toStringArray(translation.foodPairings),
      heroImageAlt: translation.heroImageAlt ?? translation.name,
      suggestedServingTemp: translation.suggestedServingTemp,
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

    return {
      id: product.id,
      slug: product.slug,
      name: translation.name,
      shortDescription: translation.shortDescription,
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

  return {
    id: product.id,
    slug: product.slug,
    name: translation.name,
    shortDescription: translation.shortDescription,
    tastingNotes: toStringArray(translation.tastingNotes),
    foodPairings: toStringArray(translation.foodPairings),
    heroImageAlt: translation.heroImageAlt ?? translation.name,
    suggestedServingTemp: translation.suggestedServingTemp,
    voiceFiles,
  };
}

type FallbackProduct = {
  id: string;
  slug: string;
  translations: TranslationFields[];
  voiceFiles?: VoiceFileFields[];
};

const FALLBACK_PRODUCTS: FallbackProduct[] = [
  {
    id: "fallback-isaribi",
    slug: "amanoto-isaribi",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "Ten no To ISARIBI Junmai Ginjo",
        shortDescription:
          "Shiromomo mitaina kaori to kaifuu o omoawaseru mineral-kan ga saeru ippon.",
        tastingNotes: [
          "Shiro-momo no kaori",
          "Kaifuu o omoawaseru mineral",
          "Kire no aru yo-in",
        ],
        foodPairings: ["Shioyaki no saba", "Shitorasu no marine"],
        heroImageAlt: "Bottle of Ten no To ISARIBI Junmai Ginjo",
        suggestedServingTemp: "Hiyashite 8-10C de douzo.",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Amanoto ISARIBI Junmai Ginjo",
        shortDescription:
          "Stone-fruit aromas lead to a clean, seaside finish with gentle sweetness.",
        tastingNotes: [
          "White peach",
          "Sea breeze minerality",
          "Smooth, dry finish",
        ],
        foodPairings: [
          "Grilled mackerel with citrus",
          "Scallops dressed with yuzu",
        ],
        heroImageAlt: "Bottle of Amanoto ISARIBI Junmai Ginjo",
        suggestedServingTemp: "Serve chilled between 8–10 °C.",
      },
    ],
    voiceFiles: [],
  },
  {
    id: "fallback-urakasumi",
    slug: "urakasumi-zen",
    translations: [
      {
        languageCode: LanguageCode.JA,
        name: "Urakasumi Zen Junmai Ginjo",
        shortDescription:
          "Odayaka na ginjo-ka to marumi no aru umami ga chouwa suru teiban no ippon.",
        tastingNotes: [
          "Jukushita meron",
          "Kome no umami",
          "Yawaraka na yoin",
        ],
        foodPairings: ["Tai no kobujime", "Sansho kaoru yakitori"],
        heroImageAlt: "Bottle of Urakasumi Zen Junmai Ginjo",
        suggestedServingTemp:
          "Hiyashite 12C zen-go mata wa joon de mo oishiku tanoshimeru.",
      },
      {
        languageCode: LanguageCode.EN,
        name: "Urakasumi Zen Junmai Ginjo",
        shortDescription:
          "A gentle ginjo bouquet with silky textures and a quietly savory finish.",
        tastingNotes: [
          "Ripe melon",
          "Steamed rice sweetness",
          "Soft, persistent finish",
        ],
        foodPairings: [
          "Kombu-cured sea bream",
          "Yakitori seasoned with sansho",
        ],
        heroImageAlt: "Bottle of Urakasumi Zen Junmai Ginjo",
        suggestedServingTemp:
          "Enjoy lightly chilled around 12 °C or at a cool room temperature.",
      },
    ],
    voiceFiles: [],
  },
];
