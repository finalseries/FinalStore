import Link from "next/link";
import { StarIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import type { AppSummary } from "@/lib/catalog/types";
import { formatStars, platformLabels } from "@/lib/labels";

/** One app in a list. `note` replaces the platform line, for example with who recommended it. */
export function AppRow({ app, note }: { app: AppSummary; note?: string }) {
  return (
    <Link
      href={`/apps/${app.id}/`}
      prefetch={false}
      className="group flex min-w-0 gap-4 rounded-xl p-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <AppIcon app={app} className="size-14" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-base font-bold">{app.name}</span>
          <span className="flex shrink-0 items-center gap-1 text-[13px] text-muted-foreground tabular-nums">
            <StarIcon aria-hidden className="size-3.5" />
            <span className="sr-only">GitHub 星數</span>
            {formatStars(app.stars)}
          </span>
        </span>
        <span className="mt-0.5 line-clamp-2 text-[15px] leading-snug">{app.tagline}</span>
        <span className="mt-1 block truncate text-[13px] text-muted-foreground">
          {note ?? app.platforms.map((p) => platformLabels[p]).join("、")}
        </span>
      </span>
    </Link>
  );
}

export function AppGrid({ apps, note }: { apps: AppSummary[]; note?: (app: AppSummary) => string | undefined }) {
  return (
    <ul className="-mx-3 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
      {apps.map((app) => (
        <li key={app.id} className="min-w-0">
          <AppRow app={app} note={note?.(app)} />
        </li>
      ))}
    </ul>
  );
}
