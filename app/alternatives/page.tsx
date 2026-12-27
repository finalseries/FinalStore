import type { Metadata } from "next";
import Link from "next/link";

import { AppIcon } from "@/components/site/app-icon";
import { PageTitle } from "@/components/site/section";
import { getAlternatives, getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "找付費軟體的開源替代品",
  description: "從你正在用的付費或封閉軟體，找到能接手的開源軟體。",
};

export default function AlternativesPage() {
  return (
    <>
      <PageTitle title="找替代品">從你正在用的軟體找起。功能不會完全一樣，換之前先看看介紹和畫面。</PageTitle>
      <ul className="page-x grid gap-x-10 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {getProducts().map((p) => (
          <li key={p.slug} className="min-w-0">
            <Link
              href={`/alternatives/${p.slug}/`}
              prefetch={false}
              className="flex h-full min-h-20 items-center justify-between gap-4 border-b py-3 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="min-w-0">
                <span className="block text-lg font-bold">{p.name}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {p.kind}，{p.appIds.length} 個替代品
                </span>
              </span>
              <span className="flex shrink-0 gap-1.5">
                {getAlternatives(p.slug)
                  .slice(0, 3)
                  .map((app) => (
                    <AppIcon key={app.id} app={app} className="size-10" />
                  ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
