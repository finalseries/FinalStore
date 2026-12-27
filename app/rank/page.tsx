import type { Metadata } from "next";

import { RankingPage } from "@/components/site/ranking";
import { getRankings } from "@/lib/rank";

const [first] = getRankings();

export const metadata: Metadata = {
  title: "排行榜",
  description: "最多人推薦、最多星、最新收錄和剛發布新版的開源軟體。",
  alternates: { canonical: `/rank/${first.id}/` },
};

export default function RankIndexPage() {
  return <RankingPage ranking={first} />;
}
