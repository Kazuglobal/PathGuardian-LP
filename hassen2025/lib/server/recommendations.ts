import "server-only";

import type { Recommendation, LanguageCode, Prisma } from "@prisma/client";

import type { Locale } from "@/app/i18n/settings";
import { preferredLanguages } from "@/lib/language";
import { prisma } from "@/lib/prisma";
import {
  getPublishedProducts,
  buildProductHeroImage,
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
  const includeKeys = resolveIncludeKeys(languages);

  const byVisitor = visitorId
    ? await prisma.recommendation.findMany({
        where: { visitorId },
        include: includeKeys.recommendationInclude,
        orderBy: { rank: "asc" },
        take: MAX_RECOMMENDATIONS,
      })
    : [];

  if (byVisitor.length > 0) {
    return mapToRecommendationItems(
      byVisitor as (Recommendation & Record<string, unknown>)[],
      languages,
      includeKeys.recommendationProductField,
      includeKeys.productTranslationsField,
    );
  }

  const fallbacks = await getPublishedProducts(locale);
  return fallbacks.slice(0, MAX_RECOMMENDATIONS).map((product, index) => ({
    ...product,
    source: "trending",
    rank: index + 1,
  }));
}

function mapToRecommendationItems(
  rows: (Recommendation & Record<string, unknown>)[],
  languages: LanguageCode[],
  productField: string,
  translationsField: string,
): RecommendationItem[] {
  return rows
    .map((row) => {
      const container = row as Record<string, unknown>;
      const product = container[productField] as
        | (Record<string, unknown> & {
            id: string;
            slug: string;
          })
        | undefined;

      if (!product) {
        return null;
      }

      const translationsRaw = product[translationsField];
      const translations = Array.isArray(translationsRaw)
        ? (translationsRaw as {
            languageCode: LanguageCode;
            name: string;
            shortDescription: string;
            heroImageAlt?: string | null;
          }[])
        : [];

      const translation = pickTranslation(translations, languages);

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
    heroImageAlt?: string | null;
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

type RuntimeModelField = {
  name: string;
  kind: string;
  type: string;
};

type RuntimeModels =
  | {
      [modelName: string]: {
        fields: RuntimeModelField[];
      };
    }
  | undefined;

type RuntimeAwarePrisma = {
  _runtimeDataModel?: {
    models?: RuntimeModels;
  };
};

function resolveRelationFieldName(
  models: RuntimeModels,
  modelName: string,
  targetType: string,
  fallback: string,
): string {
  const model = models?.[modelName];
  if (!model) {
    return fallback;
  }

  const match = model.fields.find(
    (field) => field.kind === "object" && field.type === targetType,
  );

  return match?.name ?? fallback;
}

function resolveIncludeKeys(
  languages: LanguageCode[],
): {
  recommendationInclude: Prisma.RecommendationInclude;
  recommendationProductField: string;
  productTranslationsField: string;
} {
  const runtimeModels = (
    prisma as unknown as RuntimeAwarePrisma
  )._runtimeDataModel?.models;

  const productField = resolveRelationFieldName(
    runtimeModels,
    "Recommendation",
    "Product",
    "product",
  );

  const translationsField = resolveRelationFieldName(
    runtimeModels,
    "Product",
    "ProductTranslation",
    "translations",
  );

  const include = {
    [productField]: {
      include: {
        [translationsField]: {
          where: { languageCode: { in: languages } },
        },
      },
    },
  } as unknown as Prisma.RecommendationInclude;

  return {
    recommendationInclude: include,
    recommendationProductField: productField,
    productTranslationsField: translationsField,
  };
}
