import { fontClassNameFor } from "@/app/fonts";
import { getDictionary } from "@/app/i18n/get-dictionary";
import {
  defaultLocale,
  isLocale,
  locales,
  type Locale,
} from "@/app/i18n/settings";

type LocalePageProps = {
  params: { locale: string };
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleHome({ params }: LocalePageProps) {
  const locale = normaliseLocale(params.locale);
  const dictionary = await getDictionary(locale);
  const fontClassName = fontClassNameFor(locale);

  return (
    <main className={fontClassName}>
      <p>{dictionary.common.tagline}</p>
      <h1>{dictionary.home.heroTitle}</h1>
      <p>{dictionary.home.heroDescription}</p>
    </main>
  );
}

function normaliseLocale(maybeLocale: string): Locale {
  const candidate = maybeLocale.toLowerCase();
  return isLocale(candidate) ? candidate : defaultLocale;
}
