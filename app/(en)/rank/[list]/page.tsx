import type { Metadata } from "next";

import { RankPage, rankMetadata, rankParams } from "@/components/pages/rank";

type Props = { params: Promise<{ list: string }> };

export const dynamicParams = false;
export const generateStaticParams = rankParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { list } = await params;
  return rankMetadata("en", list);
}

export default async function Page({ params }: Props) {
  return <RankPage lang="en" {...await params} />;
}
