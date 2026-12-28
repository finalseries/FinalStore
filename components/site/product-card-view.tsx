import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import type { CategoryId } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export interface ProductPreviewApp {
  id: string;
  name: string;
  icon: string | null;
  category?: CategoryId;
}

export interface ProductCardData {
  slug: string;
  name: string;
  kind: string;
  aliases: string[];
  totalCount: number;
  previewApps: ProductPreviewApp[];
}

/** Pure view safe for both server and client components without pulling catalog.json into client JS. */
export function ProductCardView({ item }: { item: ProductCardData }) {
  const extra = item.totalCount - item.previewApps.length;
  return (
    <Link
      href={`/alternatives/${item.slug}/`}
      prefetch={false}
      className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-border/60 bg-muted/65 p-4 transition-colors outline-none hover:border-primary/30 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:p-5"
    >
      <span>
        <span className="flex items-start justify-between gap-2">
          <span className="text-lg leading-snug font-extrabold transition-colors group-hover:text-primary">
            {item.name}
          </span>
          <ArrowRightIcon
            aria-hidden
            className="mt-1 size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </span>
        <span className="mt-0.5 block text-[14.5px] text-muted-foreground">{item.kind}</span>
      </span>
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center -space-x-2">
          {item.previewApps.map((app, i) => (
            <AppIcon
              key={app.id}
              app={app}
              className={cn(
                "size-9 ring-2 ring-background transition-transform group-hover:translate-x-0 sm:size-9.5",
                i === 3 && "max-sm:hidden",
              )}
            />
          ))}
          {extra > 0 && (
            <span className="grid size-9 place-items-center rounded-[22%] bg-background text-xs font-extrabold text-muted-foreground ring-2 ring-border/70 tabular-nums max-sm:hidden sm:size-9.5">
              +{extra}
            </span>
          )}
        </span>
        <span className="text-[13.5px] font-bold whitespace-nowrap text-primary tabular-nums">
          {item.totalCount} 套替代
        </span>
      </span>
    </Link>
  );
}
