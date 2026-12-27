import type { Metadata } from "next";
import { Suspense } from "react";

import { AppBrowser } from "@/components/site/app-browser";
import { AppGrid } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import { getSummaries, getTags } from "@/lib/catalog";
import { CATEGORY_IDS, PLATFORM_IDS, type SourceId } from "@/lib/catalog/types";
import { sourceLabels } from "@/lib/labels";

export const metadata: Metadata = {
  title: "全部軟體",
  description: "依平台和用途篩選開源軟體，也可以搜尋你想換掉的付費軟體。",
};

export default function AppsPage() {
  const apps = getSummaries();
  const top = [...apps].sort((a, b) => b.stars - a.stars).slice(0, 60);
  return (
    <>
      <PageTitle title="全部軟體" />
      {/* The plain list is what the static page ships with; the filters take over once the address is known. */}
      <Suspense
        fallback={
          <div className="page-x py-5">
            <AppGrid apps={top} />
          </div>
        }
      >
        <AppBrowser
          top={top}
          total={apps.length}
          tags={getTags().map(({ id, label }) => ({ id, label }))}
          platforms={PLATFORM_IDS.filter((id) => apps.some((a) => a.platforms.includes(id)))}
          categories={CATEGORY_IDS.filter((id) => apps.some((a) => a.category === id))}
          sources={(Object.keys(sourceLabels) as SourceId[]).filter((id) =>
            apps.some((a) => a.sources.some((s) => s.source === id)),
          )}
        />
      </Suspense>
    </>
  );
}
