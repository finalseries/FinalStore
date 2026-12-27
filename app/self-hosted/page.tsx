import type { Metadata } from "next";

import { AppGrid } from "@/components/site/app-row";
import { PageTitle, Section } from "@/components/site/section";
import { getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { categoryLabels } from "@/lib/labels";

export const metadata: Metadata = {
  title: "自架服務",
  description: "能架在自己的主機或 NAS 上的開源服務，依用途分類。",
};

export default function SelfHostedPage() {
  const apps = getSummaries()
    .filter((a) => a.platforms.includes("selfhosted"))
    .sort((a, b) => b.stars - a.stars);

  return (
    <>
      <PageTitle title="自架服務">
        裝在自己的主機或 NAS 上，資料留在家裡。多半要會用 Docker，比一般軟體花時間。
      </PageTitle>
      {CATEGORY_IDS.map((id) => {
        const list = apps.filter((a) => a.category === id);
        if (list.length === 0) return null;
        return (
          <Section key={id} title={categoryLabels[id]} className="py-7 sm:py-9">
            <AppGrid apps={list} />
          </Section>
        );
      })}
    </>
  );
}
