import Link from "next/link";

import type { ProductSummary } from "@/lib/server/products";

type ProductCardProps = {
  product: ProductSummary;
  href: string;
  ctaLabel: string;
};

export function ProductCard({ product, href, ctaLabel }: ProductCardProps) {
  return (
    <article className="product-card">
      <h2 className="product-card__title">
        <Link href={href}>{product.name}</Link>
      </h2>
      <p className="product-card__description">{product.shortDescription}</p>
      <Link href={href} className="product-card__cta">
        {ctaLabel}
      </Link>
    </article>
  );
}
