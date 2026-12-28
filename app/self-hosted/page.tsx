import type { Metadata } from "next";

import { AppGrid } from "@/components/site/app-row";
import { PageTitle, Section } from "@/components/site/section";
import { getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
import { categoryLabels } from "@/lib/labels";

export const metadata: Metadata = {
  title: "自架服務",
  description: "能架在自己的主機或 NAS 上的開源服務，依用途分類。",
};

export default function SelfHostedPage() {
  const apps = getSummaries()
    .filter((a) => a.platforms.includes("selfhosted"))
    .sort((a, b) => b.stars - a.stars);

  const groups = CATEGORY_IDS.map((id) => ({
    id,
    list: apps.filter((a) => a.category === id),
  })).filter((g) => g.list.length > 0);

  return (
    <>
      <PageTitle title="自架服務">
        共收錄 <strong className="font-bold text-foreground tabular-nums">{apps.length}</strong>{" "}
        套能裝在自己主機或 NAS 上的服務，資料留在家裡。多半要會用 Docker，比一般軟體花時間。
      </PageTitle>

      <nav
        aria-label="自架服務分類快速跳轉"
        className="sticky top-16 z-30 mt-4 border-y border-border/70 bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/75 sm:top-18"
      >
        <ul className="page-x flex items-center gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {groups.map(({ id, list }) => {
            const Icon = categoryIcons[id];
            return (
              <li key={id} className="shrink-0">
                <a
                  href={`#cat-${id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[14px] font-bold transition-colors outline-none hover:bg-primary-soft hover:text-primary focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <Icon aria-hidden className="size-3.5 text-primary" />
                  <span>{categoryLabels[id]}</span>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">{list.length}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {groups.map(({ id, list }) => {
        const Icon = categoryIcons[id];
        return (
          <Section
            key={id}
            id={`cat-${id}`}
            title={`${categoryLabels[id]}（${list.length}）`}
            icon={
              <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon aria-hidden className="size-4.5" />
              </span>
            }
            className="scroll-mt-32 py-7 sm:py-9"
          >
            <AppGrid apps={list} />
          </Section>
        );
      })}
    </>
  );
}
