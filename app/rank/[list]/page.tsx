import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RankingPage } from "@/components/site/ranking";
import { getRankings } from "@/lib/rank";

type Props = { params: Promise<{ list: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getRankings().map((r) => ({ list: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { list } = await params;
  const ranking = getRankings().find((r) => r.id === list);
  if (!ranking) return {};
  return {
    title: `${ranking.title}的開源軟體`,
    description: ranking.description,
    alternates: { canonical: `/rank/${list}/` },
  };
}

export default async function RankListPage({ params }: Props) {
  const { list } = await params;
  const ranking = getRankings().find((r) => r.id === list);
  if (!ranking) notFound();
  return <RankingPage ranking={ranking} />;
}
