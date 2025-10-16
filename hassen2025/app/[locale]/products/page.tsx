import { getDictionary } from "@/app/i18n/get-dictionary";
import { locales } from "@/app/i18n/settings";
import { ProductCard } from "@/components/product/product-card";
import { normalizeLocale } from "@/lib/locale";
import { getPublishedProducts } from "@/lib/server/products";

type ProductsPageProps = {
  params: { locale: string };
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ProductsPage({ params }: ProductsPageProps) {
  const locale = normalizeLocale(params.locale);
  const dictionary = await getDictionary(locale);

  const products = await getPublishedProducts(locale);
  const copy = dictionary.products.list;

  return (
    <main>
      <h1>{copy.title}</h1>

      {products.length === 0 ? (
        <p>{copy.empty}</p>
      ) : (
        <div className="product-list">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              href={`/${locale}/products/${product.slug}`}
              ctaLabel={copy.cta}
            />
          ))}
        </div>
      )}
    </main>
  );
}
