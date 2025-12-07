import Link from "next/link";

import { getDictionary } from "@/app/i18n/get-dictionary";
import { locales } from "@/app/i18n/settings";
import { HeroSlider } from "@/components/home/hero-slider";
import { normalizeLocale } from "@/lib/locale";
import { getPublishedProducts } from "@/lib/server/products";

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
  const products = await getPublishedProducts(locale);

  const heroSlides = products.slice(0, 5).map((product) => ({
    id: product.id,
    title: product.name,
    description: product.shortDescription,
    image: product.heroImage,
    href: `/${locale}/products/${product.slug}`,
  }));

  const sliderLabels: {
    label: string;
    previous: string;
    next: string;
    slide: string;
  } =
    dictionary.home.heroSlider ?? {
      label: dictionary.home.heroTitle,
      previous: "Previous slide",
      next: "Next slide",
      slide: "Slide",
    };

  return (
    <main className="home">
      <section className="home-hero">
        <div className="home-hero__copy">
          <p className="home-hero__tagline">{dictionary.common.tagline}</p>
          <h1 className="home-hero__title">{dictionary.home.heroTitle}</h1>
          <p className="home-hero__description">
            {dictionary.home.heroDescription}
          </p>

          <div className="home-links home-hero__links">
            <Link href={`/${locale}/products`} className="home-links__item">
              {nav.products}
            </Link>
            <Link
              href={`/${locale}/recommendations`}
              className="home-links__item"
            >
              {nav.recommendations}
            </Link>
          </div>
        </div>

        {heroSlides.length > 0 ? (
          <HeroSlider
            slides={heroSlides}
            ctaLabel={dictionary.products.list.cta}
            sliderLabel={sliderLabels.label}
            controlsLabel={{
              previous: sliderLabels.previous,
              next: sliderLabels.next,
              slide: sliderLabels.slide,
            }}
          />
        ) : null}
      </section>
    </main>
  );
}
