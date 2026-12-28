import type { Metadata } from "next";

import { AlternativesBrowser } from "@/components/site/alternatives-browser";
import { toProductCardData } from "@/components/site/product-card";
import { PageTitle } from "@/components/site/section";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "找付費軟體的開源替代品",
  description: "從你正在用的付費或封閉軟體，找到能接手的開源軟體。",
};

export default function AlternativesPage() {
  const items = getProducts().map(toProductCardData);
  return (
    <>
      <PageTitle title="找替代品">
        從你正在用的 {items.length} 款付費或封閉軟體找起。功能不會完全一樣，換之前先看看介紹和畫面。
      </PageTitle>
      <AlternativesBrowser items={items} />
    </>
  );
}
