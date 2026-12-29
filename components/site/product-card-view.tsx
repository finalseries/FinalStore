import { Link } from "@/components/site/lang";
import { ArrowRightIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import type { CategoryId, Lang } from "@/lib/catalog/types";
import { i18n, plural } from "@/lib/i18n";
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

/** A product people already use, with the icons of what can replace it. Pure view safe for both server and client components without pulling catalog.json into client JS. */
export function ProductCardView({ lang, item }: { lang: Lang; item: ProductCardData }) {
  const extra = item.totalCount - item.previewApps.length;
  return (
    <Link
      href={`/alternatives/${item.slug}/`}
      prefetch={false}
      className="group flex h-full flex-col justify-between gap-4 rounded-2xl bg-muted p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:p-5"
    >
      <span>
        <span className="flex items-start justify-between gap-2">
          <span className="text-lg leading-snug font-bold transition-colors group-hover:text-primary">
            {item.name}
          </span>
          <ArrowRightIcon
            aria-hidden
            className="mt-1 size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </span>
        <span className="mt-0.5 block text-[15px] text-muted-foreground">{item.kind}</span>
      </span>
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center -space-x-2">
          {item.previewApps.map((app, i) => (
            <AppIcon
              key={app.id}
              app={app}
              className={cn("size-9 ring-2 ring-muted transition-colors group-hover:ring-accent sm:size-9.5", i === 3 && "max-sm:hidden")}
            />
          ))}
          {extra > 0 && (
            <span className="grid size-9 place-items-center rounded-[22%] bg-background text-[13px] font-bold text-muted-foreground ring-2 ring-muted tabular-nums max-sm:hidden sm:size-9.5">
              +{extra}
            </span>
          )}
        </span>
        <span className="text-[14px] font-bold whitespace-nowrap text-primary tabular-nums">
          {i18n(lang).t(plural(item.totalCount, "app"), `${item.totalCount} 個`)}
        </span>
      </span>
    </Link>
  );
}
