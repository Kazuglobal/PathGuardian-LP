import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/app/i18n/get-dictionary";
import { ProductDetailSection } from "@/components/product/product-detail";
import type { ProductDetailCopy } from "@/components/product/product-detail";
import { VoiceQuestion } from "@/components/voice-question";
import { normalizeLocale } from "@/lib/locale";
import { getProductBySlug } from "@/lib/server/products";

type ProductPageProps = {
  params: { locale: string; slug: string };
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const locale = normalizeLocale(params.locale);
  const product = await getProductBySlug(locale, params.slug);

  if (!product) {
    return {};
  }

  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const locale = normalizeLocale(params.locale);
  const dictionary = await getDictionary(locale);
  const product = await getProductBySlug(locale, params.slug);

  if (!product) {
    notFound();
  }

  const detailCopy = dictionary.products.detail;
  const qaCopy = dictionary.qa;
  const copy: ProductDetailCopy = {
    tastingNotesTitle: detailCopy.tastingNotesTitle,
    tastingNotesFallback: detailCopy.tastingNotesFallback,
    foodPairingsTitle: detailCopy.foodPairingsTitle,
    foodPairingsFallback: detailCopy.foodPairingsFallback,
    servingTemperatureTitle: detailCopy.servingTemperatureTitle,
    audioSectionTitle: detailCopy.audioSectionTitle,
    audioUnavailable: detailCopy.audioUnavailable,
    transcriptLabel: detailCopy.transcriptLabel,
    playLabel: detailCopy.playLabel,
    pauseLabel: detailCopy.pauseLabel,
    errorLabel: detailCopy.errorLabel,
    scenarioLabels: detailCopy.scenario,
  };

  return (
    <main>
      <ProductDetailSection product={product} copy={copy} />
      <VoiceQuestion locale={locale} productId={product.id} copy={qaCopy} />
    </main>
  );
}
