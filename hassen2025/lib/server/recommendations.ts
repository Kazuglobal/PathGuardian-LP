import "server-only";

import type { Recommendation, LanguageCode } from "@prisma/client";

import type { Locale } from "@/app/i18n/settings";
import { preferredLanguages } from "@/lib/language";
import { prisma } from "@/lib/prisma";
import {
  getPublishedProducts,
  type ProductSummary,
} from "@/lib/server/products";

export type RecommendationItem = ProductSummary & {
  source: Recommendation["source"];
  rank: Recommendation["rank"];
};

const MAX_RECOMMENDATIONS = 6;

export async function getRecommendations(
  locale: Locale,
  visitorId?: string,
) {
  const languages = preferredLanguages(locale);

  const byVisitor = visitorId
    ? await prisma.recommendation.findMany({
        where: { visitorId },
        include: {
          product: {
            include: {
              translations: {
                where: { languageCode: { in: languages } },
              },
            },
          },
        },
        orderBy: { rank: "asc" },
        take: MAX_RECOMMENDATIONS,
      })
    : [];

  if (byVisitor.length > 0) {
    return mapToRecommendationItems(byVisitor, languages);
  }

  const fallbacks = await getPublishedProducts(locale);
  return fallbacks.slice(0, MAX_RECOMMENDATIONS).map((product, index) => ({
    ...product,
    source: "trending",
    rank: index + 1,
  }));
}

function mapToRecommendationItems(
  rows: {
    product: {
      translations: {
        languageCode: LanguageCode;
        name: string;
        shortDescription: string;
      }[];
      id: string;
      slug: string;
    };
    source: string;
    rank: number;
  }[],
  languages: LanguageCode[],
): RecommendationItem[] {
  return rows
    .map((row) => {
      const translation = pickTranslation(row.product.translations, languages);

      if (!translation) {
        return null;
      }

      return {
        id: row.product.id,
        slug: row.product.slug,
        name: translation.name,
        shortDescription: translation.shortDescription,
        source: row.source,
        rank: row.rank,
      } satisfies RecommendationItem;
    })
    .filter((item): item is RecommendationItem => Boolean(item));
}

function pickTranslation(
  translations: {
    languageCode: LanguageCode;
    name: string;
    shortDescription: string;
  }[],
  languages: LanguageCode[],
) {
  if (!translations.length) {
    return null;
  }

  for (const language of languages) {
    const hit = translations.find(
      (translation) => translation.languageCode === language,
    );
    if (hit) {
      return hit;
    }
  }

  return translations[0] ?? null;
}
