import Link from "next/link";

import { AppIcon } from "@/components/site/app-icon";
import { getAlternatives } from "@/lib/catalog";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

/** A product people already use, with the icons of what can replace it. */
export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/alternatives/${product.slug}/`}
      prefetch={false}
      className="flex h-full flex-col justify-between gap-5 rounded-2xl bg-muted p-4 outline-none sm:p-5 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span>
        <span className="block text-lg leading-snug font-extrabold">{product.name}</span>
        <span className="mt-0.5 block text-[15px] text-muted-foreground">{product.kind}</span>
      </span>
      <span className="flex items-center gap-1.5 sm:gap-2">
        {getAlternatives(product.slug)
          .slice(0, 4)
          .map((app, i) => (
            <AppIcon key={app.id} app={app} className={cn("size-9 sm:size-10", i === 3 && "max-sm:hidden")} />
          ))}
        <span className="ml-auto text-[15px] max-sm:hidden font-semibold whitespace-nowrap text-primary">
          {product.appIds.length} 個
        </span>
      </span>
    </Link>
  );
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
