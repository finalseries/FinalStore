import type { Metadata } from "next";

import { ProductGrid } from "@/components/site/product-card";
import { PageTitle } from "@/components/site/section";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "找付費軟體的開源替代品",
  description: "從你正在用的付費或封閉軟體，找到能接手的開源軟體。",
};

export default function AlternativesPage() {
  return (
    <>
      <PageTitle title="找替代品">從你正在用的軟體找起。功能不會完全一樣，換之前先看看介紹和畫面。</PageTitle>
      <div className="page-x py-6">
        <ProductGrid products={getProducts()} />
      </div>
    </>
  );
}
