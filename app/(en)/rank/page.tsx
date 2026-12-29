import { RankPage, rankMetadata } from "@/components/pages/rank";

export const metadata = rankMetadata("en");

export default function Page() {
  return <RankPage lang="en" />;
}
