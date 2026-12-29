import { ProductCardView, type ProductCardData } from "@/components/site/product-card-view";
import { getAlternatives } from "@/lib/catalog";
import type { Lang, Product } from "@/lib/catalog/types";

export { ProductCardView, type ProductCardData };

export function toProductCardData(lang: Lang, product: Product): ProductCardData {
  const apps = getAlternatives(lang, product.slug);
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

export function ProductGrid({ lang, products }: { lang: Lang; products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <li key={p.slug} className="min-w-0">
          <ProductCardView lang={lang} item={toProductCardData(lang, p)} />
        </li>
      ))}
    </ul>
  );
}
