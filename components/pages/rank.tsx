import { notFound } from "next/navigation";

import { Link } from "@/components/site/lang";

import { AppRow } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";
import { getRankings } from "@/lib/rank";
import { cn } from "@/lib/utils";

const medals = [
  "bg-amber-500/18 text-amber-600 ring-1 ring-amber-500/40 dark:text-amber-400",
  "bg-slate-400/20 text-slate-600 ring-1 ring-slate-400/45 dark:text-slate-300",
  "bg-orange-500/16 text-orange-700 ring-1 ring-orange-500/35 dark:text-orange-400",
];

export const rankParams = () => getRankings("en").map((r) => ({ list: r.id }));

/** Without `list` this is the /rank/ page, which shows the first ranking. */
const find = (lang: Lang, list?: string) => {
  const all = getRankings(lang);
  return list ? all.find((r) => r.id === list) : all[0];
};

export function rankMetadata(lang: Lang, list?: string) {
  const { t } = i18n(lang);
  const ranking = find(lang, list);
  if (!ranking) return {};
  return pageMetadata(lang, `/rank/${ranking.id}/`, {
    title: list ? t(`${ranking.title}: open-source apps`, `${ranking.title}的開源軟體`) : t("Rankings", "排行榜"),
    description: ranking.description,
  });
}

export function RankPage({ lang, list }: { lang: Lang; list?: string }) {
  const { t } = i18n(lang);
  const all = getRankings(lang);
  const ranking = find(lang, list);
  if (!ranking) notFound();
  return (
    <>
      <PageTitle title={t("Rankings", "排行榜")} />
      <div className="page-x py-3">
        <nav
          aria-label={t("Ranking type", "排行方式")}
          className="-mx-4 flex flex-nowrap gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {all.map((r) => (
            <Link
              key={r.id}
              href={`/rank/${r.id}/`}
              aria-current={r.id === ranking.id ? "page" : undefined}
              className={cn(
                "inline-flex h-11 shrink-0 items-center rounded-full px-4.5 font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
                r.id === ranking.id ? "bg-primary text-primary-foreground shadow-2xs" : "bg-muted hover:bg-accent",
              )}
            >
              {r.title}
            </Link>
          ))}
        </nav>
        <p className="mt-4 max-w-[62ch] text-muted-foreground">{ranking.description}</p>
        <ol className="mt-5 grid gap-x-8 gap-y-1.5 lg:grid-cols-2">
          {ranking.apps.map((app, i) => {
            const podium = i < 3;
            return (
              <li
                key={app.id}
                className={cn(
                  "flex min-w-0 items-center gap-1 rounded-2xl pl-2 transition-colors",
                  podium && "border border-border/70 bg-muted/35",
                )}
              >
                <span
                  className={cn(
                    "grid shrink-0 place-items-center font-extrabold tabular-nums",
                    podium
                      ? cn("ml-1 size-8 rounded-full text-[14px]", medals[i])
                      : "w-10 text-center text-lg text-muted-foreground",
                  )}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <AppRow lang={lang} app={app} note={ranking.value(app)} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
