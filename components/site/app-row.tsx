import Link from "next/link";

import { AppIcon } from "@/components/site/app-icon";
import type { AppSummary } from "@/lib/catalog/types";
import { platformLabels, starsText } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** Looks like a button, but the whole row around it is the link. */
export function ViewPill({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full bg-primary-soft px-4.5 text-[15px] font-bold text-primary",
        className,
      )}
    >
      查看
    </span>
  );
}

/** One app in a list. `note` replaces the platform line, for example with who recommended it. */
export function AppRow({ app, note }: { app: AppSummary; note?: string }) {
  return (
    <Link
      href={`/apps/${app.id}/`}
      prefetch={false}
      className="flex min-w-0 items-center gap-4 rounded-2xl p-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <AppIcon app={app} className="size-15" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] leading-snug font-bold">{app.name}</span>
        <span className="line-clamp-2 text-[15px] leading-snug text-pretty">{app.tagline}</span>
        <span className="mt-1 block truncate text-[13px] text-muted-foreground">
          {note ?? `${starsText(app.stars)}　${app.platforms.map((p) => platformLabels[p]).join("、")}`}
        </span>
      </span>
      <ViewPill className="max-sm:hidden" />
    </Link>
  );
}

export function AppGrid({ apps, note }: { apps: AppSummary[]; note?: (app: AppSummary) => string | undefined }) {
  return (
    <ul className="-mx-3 grid gap-x-6 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
      {apps.map((app) => (
        <li key={app.id} className="min-w-0">
          <AppRow app={app} note={note?.(app)} />
        </li>
      ))}
    </ul>
  );
}
