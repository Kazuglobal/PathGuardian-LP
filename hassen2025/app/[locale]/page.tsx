import Link from "next/link";

import { getDictionary } from "@/app/i18n/get-dictionary";
import { locales } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";

type LocalePageProps = {
  params: { locale: string };
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleHome({ params }: LocalePageProps) {
  const locale = normalizeLocale(params.locale);
  const dictionary = await getDictionary(locale);
  const nav = dictionary.nav;

  return (
    <main>
      <p>{dictionary.common.tagline}</p>
      <h1>{dictionary.home.heroTitle}</h1>
      <p>{dictionary.home.heroDescription}</p>

      <div className="home-links">
        <Link href={`/${locale}/products`} className="home-links__item">
          {nav.products}
        </Link>
        <Link href={`/${locale}/recommendations`} className="home-links__item">
          {nav.recommendations}
        </Link>
      </div>
    </main>
  );
}
