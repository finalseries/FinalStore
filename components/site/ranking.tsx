import Link from "next/link";

import { AppRow } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import { getRankings, type Ranking } from "@/lib/rank";
import { cn } from "@/lib/utils";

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
                "inline-flex h-11 shrink-0 items-center rounded-xl px-4 font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
                r.id === ranking.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent",
              )}
            >
              {r.title}
            </Link>
          ))}
        </nav>
        <p className="mt-4 max-w-[62ch] text-muted-foreground">{ranking.description}</p>
        <ol className="-mx-3 mt-4 grid gap-x-10 gap-y-1 lg:grid-cols-2">
          {ranking.apps.map((app, i) => (
            <li key={app.id} className="flex min-w-0 items-center">
              <span
                className={cn(
                  "w-12 shrink-0 text-center text-xl font-bold tabular-nums",
                  i < 3 ? "text-primary" : "text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <AppRow app={app} note={ranking.value(app)} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
