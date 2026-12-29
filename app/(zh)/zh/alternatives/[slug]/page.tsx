import type { Metadata } from "next";

import { AlternativePage, alternativeMetadata, alternativeParams } from "@/components/pages/alternative";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = alternativeParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return alternativeMetadata("zh", slug);
}

export default async function Page({ params }: Props) {
  return <AlternativePage lang="zh" {...await params} />;
}
