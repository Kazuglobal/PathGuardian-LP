import Link from "next/link";
import { cookies } from "next/headers";

import { getDictionary } from "@/app/i18n/get-dictionary";
import { locales } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";
import { getRecommendations } from "@/lib/server/recommendations";
import { VoiceQuestion } from "@/components/voice-question";

const VISITOR_COOKIE = "visitor_id";

type SourceLabels = Record<
  "trending" | "history" | "ai" | "default",
  string
>;

type RecommendationsPageProps = {
  params: { locale: string };
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RecommendationsPage({
  params,
}: RecommendationsPageProps) {
  const locale = normalizeLocale(params.locale);
  const dictionary = await getDictionary(locale);
  const visitorId = cookies().get(VISITOR_COOKIE)?.value;

  const items = await getRecommendations(locale, visitorId);
  const copy = dictionary.recommendations;
  const sourceLabels = copy.sourceLabels as SourceLabels;
  const cta = dictionary.products.list.cta;
  const qaCopy = dictionary.qa;
  const isFallback =
    items.length > 0 && items.every((item) => item.source === "trending");

  return (
    <main>
      <h1>{copy.title}</h1>
      <p>{copy.intro}</p>

      {items.length === 0 ? (
        <p>{copy.empty}</p>
      ) : (
        <>
          {isFallback && (
            <p className="recommendations__note">{copy.fallback}</p>
          )}
          <div className="product-list">
            {items.map((item) => (
              <article className="product-card" key={item.id}>
                <h2 className="product-card__title">
                  <Link href={`/${locale}/products/${item.slug}`}>
                    {item.name}
                  </Link>
                </h2>
                <p className="product-card__description">
                  {item.shortDescription}
                </p>
                <p className="product-card__meta">
                  {sourceLabels[item.source as keyof SourceLabels] ?? sourceLabels.default}
                </p>
                <Link
                  href={`/${locale}/products/${item.slug}`}
                  className="product-card__cta"
                >
                  {cta}
                </Link>
              </article>
            ))}
          </div>
        </>
      )}

      <VoiceQuestion locale={locale} copy={qaCopy} />
    </main>
  );
}
