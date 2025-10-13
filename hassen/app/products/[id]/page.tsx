import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/app/i18n/config";
import { getDictionary } from "@/app/i18n/server/get-dictionary";
import prisma from "@/lib/prisma";

import { AiQuestionForm } from "./components/AiQuestionForm";
import { VoicePlayer } from "./components/VoicePlayer";

const REVALIDATION_INTERVAL = 300;

export const revalidate = REVALIDATION_INTERVAL;

type PageParams = {
  params: {
    locale?: string;
    id: string;
  };
};

type ProductDetail = NonNullable<Awaited<ReturnType<typeof fetchProductDetail>>>;

const fetchProductDetail = unstable_cache(
  async (slug: string, locale: string) => {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        translations: true,
        category: {
          include: { translations: true },
        },
        mediaAssets: { orderBy: { createdAt: "asc" } },
        voiceFiles: { where: { locale } },
        analytics: true,
        reviews: {
          take: 6,
          orderBy: { createdAt: "desc" },
        },
        tastingNotes: {
          take: 6,
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!product) return null;

    const translation =
      product.translations.find((t) => t.locale === locale) ??
      product.translations.find((t) => t.locale === DEFAULT_LOCALE);

    const categoryTranslation =
      product.category?.translations.find((t) => t.locale === locale) ??
      product.category?.translations.find((t) => t.locale === DEFAULT_LOCALE);

    return {
      id: product.id,
      slug: product.slug,
      defaultName: product.defaultName,
      name: translation?.name ?? product.defaultName,
      description: translation?.description ?? "",
      tastingNote: translation?.tastingNote ?? "",
      foodPairing: translation?.foodPairing ?? "",
      category: categoryTranslation?.name ?? product.category?.defaultName ?? null,
      abv: product.abv,
      polishingRatio: product.polishingRatio,
      riceType: product.riceType,
      tastingProfile: product.tastingProfile,
      mediaAssets: product.mediaAssets,
      voiceFile: product.voiceFiles[0] ?? null,
      analytics: product.analytics,
      reviews: product.reviews,
      tastingNotes: product.tastingNotes,
    };
  },
  ["product-detail"],
  { revalidate: REVALIDATION_INTERVAL }
);

export default async function ProductDetailPage({ params }: PageParams) {
  const locale = resolveLocaleParam(params.locale);
  const dictionary = await getDictionary(locale);
  const detail = await fetchProductDetail(params.id, locale);

  if (!detail) {
    notFound();
  }

  const heroImage = detail.mediaAssets[0]?.url ?? "/placeholder-product.jpg";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 bg-gradient-to-b from-white via-slate-50 to-white px-4 py-12 lg:gap-16 lg:py-20">
      <header className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <figure className="relative overflow-hidden rounded-[2.5rem] border border-amber-100/60 bg-gradient-to-br from-slate-100 via-white to-slate-50 shadow-xl shadow-amber-100/40 lg:col-span-6">
          <Image
            src={heroImage}
            alt={detail.name}
            fill
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover transition duration-700 ease-out"
            priority
          />
        </figure>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="h-px w-16 bg-gradient-to-r from-amber-300 via-amber-500 to-amber-200" />
            <div className="space-y-3">
              <p className="text-[0.7rem] uppercase tracking-[0.35em] text-amber-600/80">
                {detail.category ?? dictionary.product?.categoryFallback ?? "Other"}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 lg:text-4xl">
                {detail.name}
              </h1>
              <p className="text-base leading-relaxed text-slate-600">{detail.description}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-5 text-sm text-slate-600 sm:grid-cols-4">
            <InfoCell title={dictionary.product?.specs?.abv ?? "ABV"} value={displayValue(detail.abv, "%")} />
            <InfoCell
              title={dictionary.product?.specs?.polish ?? "Polishing"}
              value={displayValue(detail.polishingRatio, "%")}
            />
            <InfoCell title={dictionary.product?.specs?.rice ?? "Rice"} value={detail.riceType ?? "—"} />
            <InfoCell
              title={dictionary.product?.metrics?.views ?? "Views"}
              value={detail.analytics?.totalViews?.toLocaleString() ?? "0"}
            />
          </dl>

          <div className="grid gap-5 rounded-3xl border border-amber-100/60 bg-white/95 p-6 shadow-lg shadow-amber-100/40">
            <h2 className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-600/80">
              {dictionary.product?.sections?.interaction ?? "Interactive Experience"}
            </h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {detail.voiceFile ? (
                <VoicePlayer
                  src={detail.voiceFile.url}
                  label={dictionary.product?.actions?.listenVoice ?? "Listen"}
                  transcript={detail.voiceFile.transcript ?? undefined}
                />
              ) : (
                <div className="rounded-2xl border border-slate-200/60 bg-slate-50 px-4 py-5 text-sm text-slate-500">
                  {dictionary.voice?.missing ?? "No voice guide available for this product."}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="#ai-assistant"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
                >
                  🤖 {dictionary.product?.actions?.askAI ?? "Ask AI"}
                </Link>
                <button
                  type="button"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
                >
                  ★ {dictionary.product?.actions?.addFavorite ?? "Add to favorites"}
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
                >
                  ✉ {dictionary.product?.actions?.share ?? "Share"}
                </button>
              </div>
            </div>
          </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <Link
                href="#ai-assistant"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
              >
                🤖 {dictionary.product?.actions?.askAI ?? "Ask AI"}
              </Link>
              <button
                type="button"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
              >
                ★ {dictionary.product?.actions?.addFavorite ?? "Add to favorites"}
              </button>
              <button
                type="button"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
              >
                ✉ {dictionary.product?.actions?.share ?? "Share"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="grid gap-6 rounded-3xl border border-amber-100/60 bg-white/95 p-8 shadow-lg shadow-amber-100/40 lg:grid-cols-4 lg:p-10">
        <TastingCard title={dictionary.tasting?.aroma ?? "Aroma"} description={detail.tastingNote || "—"} />
        <TastingCard
          title={dictionary.tasting?.flavor ?? "Flavor"}
          description={detail.tastingProfile?.flavor ?? "—"}
        />
        <TastingCard
          title={dictionary.tasting?.mouthfeel ?? "Mouthfeel"}
          description={detail.tastingProfile?.mouthfeel ?? "—"}
        />
        <TastingCard
          title={dictionary.tasting?.pairing ?? "Pairing"}
          description={detail.foodPairing || dictionary.tasting?.pairingPlaceholder ?? "—"}
        />
      </section>

      {detail.mediaAssets.length > 1 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 lg:text-xl">
            {dictionary.product?.sections?.gallery ?? "Gallery"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.mediaAssets.slice(1).map((asset) => (
              <figure
                key={asset.id}
                className="overflow-hidden rounded-3xl border border-slate-100/70 bg-slate-50 shadow-md shadow-slate-200/50"
              >
                <Image
                  src={asset.url}
                  alt={asset.title ?? detail.name}
                  width={540}
                  height={360}
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  sizes="(max-width: 1024px) 50vw, 30vw"
                />
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <ReviewSummary
          dictionary={dictionary}
          reviews={detail.reviews}
          averageRating={detail.analytics?.averageRating ?? null}
        />
        <TastingHighlights dictionary={dictionary} tastingNotes={detail.tastingNotes} />
      </section>

      <AiQuestionForm
        locale={locale}
        labels={{
          title: dictionary.product?.sections?.aiAssistant ?? "AI Sommelier",
          description:
            dictionary.product?.aiAssistant?.description ??
            "Ask questions about this sake and receive tailored recommendations.",
          placeholder: dictionary.product?.aiAssistant?.placeholder ?? "What would you like to know?",
          ask: dictionary.product?.aiAssistant?.submit ?? "Ask",
          record: dictionary.product?.aiAssistant?.record ?? "Voice Input",
          stop: dictionary.product?.aiAssistant?.stop ?? "Stop",
          saving: dictionary.product?.aiAssistant?.saving ?? "Thinking...",
        }}
      />>
    </main>
  );
}

function resolveLocaleParam(locale: string | undefined) {
  if (locale && SUPPORTED_LOCALES.includes(locale)) {
    return locale;
  }

  const acceptLanguage = headers().get("accept-language") ?? "";
  const matched = SUPPORTED_LOCALES.find((loc) => acceptLanguage.toLowerCase().includes(loc.toLowerCase()));
  return matched ?? DEFAULT_LOCALE;
}

function InfoCell({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/50 bg-white/90 px-5 py-4 shadow-sm shadow-slate-200/40">
      <dt className="text-xs uppercase tracking-[0.18em] text-slate-500">{title}</dt>
      <dd className="mt-2 text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function TastingCard({ title, description }: { title: string; description: string }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-3xl border border-amber-100/60 bg-white/95 p-6 shadow-lg shadow-amber-100/40">
      <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-600/80">{title}</h3>
      <p className="text-sm leading-relaxed text-slate-600">{description || "—"}</p>
    </article>
  );
}

function ReviewSummary({
  dictionary,
  reviews,
  averageRating,
}: {
  dictionary: any;
  reviews: ProductDetail["reviews"];
  averageRating: number | null;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white/95 p-6 shadow-lg shadow-slate-200/60">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 lg:text-xl">
          {dictionary.product?.sections?.reviews ?? "Reviews"}
        </h2>
        {averageRating !== null && (
          <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700 shadow-sm shadow-amber-100/70">
            ★ {averageRating.toFixed(1)}
          </span>
        )}
      </div>
      {reviews.length === 0 ? (
        <p className="text-sm text-slate-500">
          {dictionary.product?.reviews?.empty ?? "No reviews have been posted yet."}
        </p>
      ) : (
        <ul className="grid gap-4">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-2xl border border-slate-200/60 bg-white/90 px-4 py-4 shadow-sm shadow-slate-200/40"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {review.rating ? `★ ${review.rating}/5` : "★"}
                </span>
                <span className="text-xs uppercase tracking-[0.18em] text-slate-400">{review.locale}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{review.body ?? "—"}</p>
              <time className="mt-3 block text-xs text-slate-400" dateTime={review.createdAt.toISOString()}>
                {review.createdAt.toLocaleDateString()}
              </time>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
      >
        {dictionary.product?.reviews?.add ?? "Leave a review"}
      </button>
    </section>
  );
}

function TastingHighlights({
  dictionary,
  tastingNotes,
}: {
  dictionary: any;
  tastingNotes: ProductDetail["tastingNotes"];
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white/95 p-6 shadow-lg shadow-slate-200/60">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 lg:text-xl">
          {dictionary.product?.sections?.tastingNotes ?? "Tasting Notes"}
        </h2>
      </div>
      {tastingNotes.length === 0 ? (
        <p className="text-sm text-slate-500">
          {dictionary.product?.tastingNotes?.empty ?? "No tasting notes recorded yet."}
        </p>
      ) : (
        <ul className="grid gap-4">
          {tastingNotes.map((note) => (
            <li
              key={note.id}
              className="rounded-2xl border border-slate-200/60 bg-white/90 px-4 py-4 shadow-sm shadow-slate-200/40"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{note.locale}</span>
                <time dateTime={note.createdAt.toISOString()}>{note.createdAt.toLocaleDateString()}</time>
              </div>
              <p className="mt-2 text-sm text-slate-600">{note.aroma ?? "—"}</p>
              {note.pairing && (
                <p className="mt-2 text-xs text-slate-500">
                  {dictionary.tasting?.pairing ?? "Pairing"}: {note.pairing}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-slate-200/70 bg-white px-4 py-3 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 touch-manipulation"
      >
        {dictionary.product?.tastingNotes?.add ?? "Record tasting note"}
      </button>
    </section>
  );
}

function displayValue(value: number | null | undefined, suffix: string) {
  if (value === null || value === undefined) return "—";
  return `${value}${suffix}`;
}


