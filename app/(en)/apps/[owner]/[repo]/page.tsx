import type { Metadata } from "next";

import { AppPage, appMetadata, appParams } from "@/components/pages/app";

type Props = { params: Promise<{ owner: string; repo: string }> };

export const dynamicParams = false;
export const generateStaticParams = appParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { owner, repo } = await params;
  return appMetadata("en", owner, repo);
}

export default async function Page({ params }: Props) {
  return <AppPage lang="en" {...await params} />;
}
