import Image from "next/image";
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
      <div className="product-card__image-wrapper">
        <Image
          src={product.heroImage.src}
          alt={product.heroImage.alt}
          width={480}
          height={360}
          className="product-card__image"
          sizes="(min-width: 1024px) 320px, 100vw"
        />
      </div>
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
