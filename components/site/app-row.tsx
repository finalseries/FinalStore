import { Link } from "@/components/site/lang";
import { ArrowLeftRightIcon, StarIcon } from "lucide-react";

import productsData from "@/data/products.json";
import { AppIcon } from "@/components/site/app-icon";
import { FavoriteButton } from "@/components/site/favorite-button";
import type { AppSummary, Lang } from "@/lib/catalog/types";
import { isReadyToUse } from "@/lib/get-action";
import { i18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const productNames = new Map(productsData.map((p) => [p.slug, p.name]));

/** Looks like a button, used on hero/featured cards where the whole card is the link. */
export function ViewPill({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full bg-primary-soft px-4.5 text-[15px] font-bold text-primary",
        className,
      )}
    >
      {i18n(lang).t("View", "查看")}
    </span>
  );
}

/** One app in a list. `note` replaces the default metadata line, for example with who recommended it. */
export function AppRow({
  lang,
  app,
  note,
  hideFavorite = false,
  hideReplaces = false,
}: {
  lang: Lang;
  app: AppSummary;
  note?: string;
  hideFavorite?: boolean;
  hideReplaces?: boolean;
}) {
  const { t, L } = i18n(lang);
  const firstReplace = !hideReplaces ? app.alternativeTo.map((slug) => productNames.get(slug)).find(Boolean) : null;
  const shownPlatforms = app.platforms.slice(0, 3).map((p) => L.platform[p]);
  const extraPlatforms = app.platforms.length - shownPlatforms.length;
  const selfHostedOnly = !isReadyToUse(app);

  return (
    <div className="group relative flex min-w-0 items-center rounded-2xl transition-colors hover:bg-muted/85">
      <Link
        href={`/apps/${app.id}/`}
        prefetch={false}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3.5 rounded-2xl p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring",
          !hideFavorite && "pr-13",
        )}
      >
        <AppIcon app={app} className="size-15" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[17px] leading-snug font-bold transition-colors group-hover:text-primary">
              {app.name}
            </span>
            {firstReplace && (
              <span className="inline-flex max-w-38 shrink-0 items-center gap-1 truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-[12px] leading-tight font-bold text-primary">
                <ArrowLeftRightIcon aria-hidden className="size-3 shrink-0" />
                <span className="truncate">{firstReplace}</span>
              </span>
            )}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[15px] leading-normal text-pretty text-foreground/90">
            {app.tagline}
          </span>
          {note ? (
            <span className="mt-1.5 flex items-center gap-1.5 truncate text-[13px] font-medium text-muted-foreground">
              <StarIcon aria-hidden className="size-3.5 shrink-0 fill-amber-400 text-amber-500" />
              <span className="truncate">{note}</span>
            </span>
          ) : (
            <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-bold text-foreground/85 tabular-nums">
                <StarIcon aria-hidden className="size-3.5 fill-amber-400 text-amber-500" />
                {lang === "en" ? (
                  <>
                    {L.count(app.stars)}
                    <span className="sr-only"> stars</span>
                  </>
                ) : (
                  L.stars(app.stars)
                )}
              </span>
              <span aria-hidden className="text-border">
                ·
              </span>
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[12.5px] font-medium text-foreground/80 group-hover:bg-background">
                {selfHostedOnly
                  ? t("Needs your own server", "需自架主機")
                  : `${shownPlatforms.join(" / ")}${extraPlatforms > 0 ? ` +${extraPlatforms}` : ""}`}
              </span>
            </span>
          )}
        </span>
      </Link>
      {!hideFavorite && (
        <FavoriteButton
          id={app.id}
          name={app.name}
          compact
          subtle
          className="absolute right-1.5 size-11 [@media(hover:hover)]:opacity-45 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:aria-pressed:opacity-100"
        />
      )}
    </div>
  );
}

export function AppGrid({
  lang,
  apps,
  note,
}: {
  lang: Lang;
  apps: AppSummary[];
  note?: (app: AppSummary) => string | undefined;
}) {
  return (
    <ul className="-mx-3 grid gap-x-6 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
      {apps.map((app) => (
        <li key={app.id} className="min-w-0">
          <AppRow lang={lang} app={app} note={note?.(app)} />
        </li>
      ))}
    </ul>
  );
}
