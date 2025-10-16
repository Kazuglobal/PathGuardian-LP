import Link from "next/link";

import type { ReactNode } from "react";

import { fontClassNameFor } from "@/app/fonts";
import { getDictionary } from "@/app/i18n/get-dictionary";
import { normalizeLocale } from "@/lib/locale";

type LocaleLayoutProps = {
  children: ReactNode;
  params: { locale: string };
};

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const locale = normalizeLocale(params.locale);
  const dictionary = await getDictionary(locale);
  const fontClassName = fontClassNameFor(locale);

  return (
    <div className={fontClassName}>
      <header className="site-header">
        <Link href={`/${locale}`} className="site-brand">
          {dictionary.common.siteTitle}
        </Link>
        <nav className="site-nav">
          <Link href={`/${locale}`} className="site-nav__link">
            {dictionary.nav.home}
          </Link>
          <Link href={`/${locale}/products`} className="site-nav__link">
            {dictionary.nav.products}
          </Link>
          <Link href={`/${locale}/recommendations`} className="site-nav__link">
            {dictionary.nav.recommendations}
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
