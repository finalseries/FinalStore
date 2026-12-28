import Link from "next/link";

import { AppRow } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import { getRankings, type Ranking } from "@/lib/rank";
import { cn } from "@/lib/utils";

const medals = [
  "bg-amber-500/18 text-amber-600 ring-1 ring-amber-500/40 dark:text-amber-400",
  "bg-slate-400/20 text-slate-600 ring-1 ring-slate-400/45 dark:text-slate-300",
  "bg-orange-500/16 text-orange-700 ring-1 ring-orange-500/35 dark:text-orange-400",
];

export function RankingPage({ ranking }: { ranking: Ranking }) {
  const all = getRankings();
  return (
    <>
      <PageTitle title="排行榜" />
      <div className="page-x py-3">
        <nav
          aria-label="排行方式"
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
                  <AppRow app={app} note={ranking.value(app)} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
