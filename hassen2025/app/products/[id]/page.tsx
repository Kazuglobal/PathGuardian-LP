import { redirect } from "next/navigation";

import { defaultLocale } from "@/app/i18n/settings";

type LegacyProductPageProps = {
  params: { id: string };
};

export default function LegacyProductPage({ params }: LegacyProductPageProps) {
  const slug = params.id;
  redirect(`/${defaultLocale}/products/${slug}`);
}
