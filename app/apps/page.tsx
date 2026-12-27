import type { Metadata } from "next";
import { Suspense } from "react";

import { AppBrowser } from "@/components/site/app-browser";
import { AppGrid } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import { getProducts, getSummaries } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "全部軟體",
  description: "依平台和用途篩選開源軟體，也可以搜尋你想換掉的付費軟體。",
};

export default function AppsPage() {
  const apps = getSummaries();
  return (
    <>
      <PageTitle title="全部軟體" />
      {/* The plain list is what the static page ships with; the filters take over once the address is known. */}
      <Suspense
        fallback={
          <div className="page-x py-5">
            <AppGrid apps={[...apps].sort((a, b) => b.stars - a.stars).slice(0, 60)} />
          </div>
        }
      >
        <AppBrowser apps={apps} products={getProducts()} />
      </Suspense>
    </>
  );
}
