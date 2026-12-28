import { getRising, getSummaries } from "@/lib/catalog";
import type { AppSummary } from "@/lib/catalog/types";
import { formatDate, sourceLabels, starsText } from "@/lib/labels";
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

export function getRankings(): Ranking[] {
  const apps = getSummaries();
  const rising = getRising(LIMIT);
  return [
    ...(rising
      ? [
          {
            id: "rising",
            title: "本週竄升",
            description: "過去 7 天增加最多 GitHub 星數的軟體。",
            apps: rising,
            value: (app: AppSummary) => `+${starsText(app.starsWeek ?? 0)}`,
          },
        ]
      : []),
    {
      id: "recommended",
      title: "最多推薦",
      description: "被最多份清單和週刊推薦過的軟體。同一份刊物推薦多次只算一個來源，次數相同再比星數。",
      apps: apps
        .filter((a) => a.sources.length > 0)
        .sort(byRecommended)
        .slice(0, LIMIT),
      value: (app) => {
        const names = [...new Set(app.sources.map((s) => sourceLabels[s.source]))];
        return `${sourceCount(app)} 來源（${names.join("、")}）· ${starsText(app.stars)}`;
      },
    },
    {
      id: "stars",
      title: "最多星",
      description: "GitHub 總星數最高的軟體。",
      apps: [...apps].sort((a, b) => b.stars - a.stars).slice(0, LIMIT),
      value: (app) => starsText(app.stars),
    },
    {
      id: "new",
      title: "最新收錄",
      description: "最近才加進這個網站的軟體。",
      apps: [...apps].sort((a, b) => b.addedAt.localeCompare(a.addedAt) || byRecommended(a, b)).slice(0, LIMIT),
      value: (app) => `${formatDate(app.addedAt)} 收錄 · ${starsText(app.stars)}`,
    },
    {
      id: "updated",
      title: "剛發布新版",
      description: "最近在 GitHub 發布新版本的軟體。",
      apps: apps
        .filter((a) => a.version)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, LIMIT),
      value: (app) => [app.version, formatDate(app.updatedAt)].filter(Boolean).join(" · "),
    },
  ];
}
