import { ProductCardView, type ProductCardData } from "@/components/site/product-card-view";
import { getAlternatives } from "@/lib/catalog";
import type { Product } from "@/lib/catalog/types";

export { ProductCardView, type ProductCardData };

export function toProductCardData(product: Product): ProductCardData {
  const apps = getAlternatives(product.slug);
  return {
    slug: product.slug,
    name: product.name,
    kind: product.kind,
    aliases: product.aliases,
    totalCount: product.appIds.length,
    previewApps: apps.slice(0, 4).map((a) => ({
      id: a.id,
      name: a.name,
      icon: a.icon,
      category: a.category,
    })),
  };
}

/** A product people already use, with the icons of what can replace it. */
export function ProductCard({ product }: { product: Product }) {
  return <ProductCardView item={toProductCardData(product)} />;
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <li key={p.slug} className="min-w-0">
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
