import "server-only";

import { Prisma, type LanguageCode, VoiceScenario } from "@prisma/client";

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

  const products = await prisma.product.findMany({
    where: { isPublished: true },
    include: {
      translations: {
        where: { languageCode: { in: languages } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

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
}

export async function getProductBySlug(locale: Locale, slug: string) {
  const languages = preferredLanguages(locale);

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
    return null;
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
