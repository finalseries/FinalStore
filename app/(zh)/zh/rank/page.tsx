import { RankPage, rankMetadata } from "@/components/pages/rank";

export const metadata = rankMetadata("zh");

export default function Page() {
  return <RankPage lang="zh" />;
}
