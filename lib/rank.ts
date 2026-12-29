import { getRising, getSummaries } from "@/lib/catalog";
import type { AppSummary, Lang } from "@/lib/catalog/types";
import { i18n, plural } from "@/lib/i18n";
import { byRecommended, sourceCount } from "@/lib/recommended";

export interface Ranking {
  id: string;
  title: string;
  description: string;
  apps: AppSummary[];
  /** The number the list is ordered by. */
  value: (app: AppSummary) => string;
}

const LIMIT = 60;

export function getRankings(lang: Lang): Ranking[] {
  const { t, L } = i18n(lang);
  const apps = getSummaries(lang);
  const rising = getRising(lang, LIMIT);
  return [
    ...(rising
      ? [
          {
            id: "rising",
            title: t("Rising this week", "本週竄升"),
            description: t("Apps that gained the most GitHub stars in the past 7 days.", "過去 7 天增加最多 GitHub 星數的軟體。"),
            apps: rising,
            value: (app: AppSummary) => `+${L.stars(app.starsWeek ?? 0)}`,
          },
        ]
      : []),
    {
      id: "recommended",
      title: t("Most recommended", "最多推薦"),
      description: t(
        "Apps picked by the most lists and newsletters. Repeat picks by one publication count once, and stars break ties.",
        "被最多份清單和週刊推薦過的軟體。同一份刊物推薦多次只算一個來源，次數相同再比星數。",
      ),
      apps: apps
        .filter((a) => a.sources.length > 0)
        .sort(byRecommended)
        .slice(0, LIMIT),
      value: (app) => {
        const names = [...new Set(app.sources.map((s) => L.source[s.source]))];
        return t(
          `${plural(sourceCount(app), "source")} (${L.list(names)}) · ${L.stars(app.stars)}`,
          `${sourceCount(app)} 來源（${L.list(names)}）· ${L.stars(app.stars)}`,
        );
      },
    },
    {
      id: "stars",
      title: t("Most stars", "最多星"),
      description: t("Apps with the most GitHub stars overall.", "GitHub 總星數最高的軟體。"),
      apps: [...apps].sort((a, b) => b.stars - a.stars).slice(0, LIMIT),
      value: (app) => L.stars(app.stars),
    },
    {
      id: "new",
      title: t("Newly added", "最新收錄"),
      description: t("Apps added to this site most recently.", "最近才加進這個網站的軟體。"),
      apps: [...apps].sort((a, b) => b.addedAt.localeCompare(a.addedAt) || byRecommended(a, b)).slice(0, LIMIT),
      value: (app) => t(
          `Added ${L.date(app.addedAt)} · ${L.stars(app.stars)}`,
          `${L.date(app.addedAt)} 收錄 · ${L.stars(app.stars)}`,
        ),
    },
    {
      id: "updated",
      title: t("Just updated", "剛發布新版"),
      description: t("Apps with a new release on GitHub.", "最近在 GitHub 發布新版本的軟體。"),
      apps: apps
        .filter((a) => a.version)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, LIMIT),
      value: (app) => [app.version, L.date(app.updatedAt)].filter(Boolean).join(" · "),
    },
  ];
}
