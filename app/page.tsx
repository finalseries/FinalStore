import Link from "next/link";

import { AppGrid } from "@/components/site/app-row";
import { LeadFeatures } from "@/components/site/featured";
import { ProductGrid } from "@/components/site/product-card";
import { SearchButton } from "@/components/site/search";
import { Section } from "@/components/site/section";
import { getProducts, getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
import { everyday, leadFeatures } from "@/lib/features";
import { isReadyToUse } from "@/lib/get-action";
import { categoryLabels, sourceLabels, starsText } from "@/lib/labels";
import { byRecommended } from "@/lib/recommended";

/** Products most people here know. */
const known = [
  "notion",
  "photoshop",
  "microsoft-office",
  "google-photos",
  "1password",
  "adobe-acrobat",
  "teamviewer",
  "premiere",
  "chatgpt",
  "winrar",
  "spotify",
  "figma",
];

export default function Home() {
  const products = getProducts();
  const summaries = getSummaries();
  // Keep home-page recommendations focused on apps ordinary visitors can directly install or open.
  const mostRecommended = summaries
    .filter((app) => isReadyToUse(app) && app.sources.length > 0)
    .sort(byRecommended)
    .slice(0, 9);
  const categories = CATEGORY_IDS.filter((id) => summaries.some((a) => a.category === id));

  return (
    <>
      <div className="page-x pt-7 pb-3 sm:pt-10">
        <h1 className="text-[32px] leading-tight font-extrabold sm:text-[40px]">你想換掉哪個軟體？</h1>
        <p className="mt-2 max-w-[54ch] text-[17px] text-muted-foreground">
          從 {summaries.length} 套持續維護的開源軟體裡，找到能接手付費軟體、直接從原作者 GitHub 下載的工具。
        </p>
        <div className="mt-5">
          <SearchButton
            placeholder="輸入想換掉的付費軟體或用途（例如 Notion、相簿、剪片、PDF）…"
            className="min-h-13 w-full max-w-2xl rounded-xl border border-input bg-background px-4 text-base hover:bg-muted/60"
          />
        </div>
      </div>

      <Section
        title="從你在用的軟體找"
        description="選一套付費或封閉的軟體，看看有哪些開源的可以接手。"
        more={{ href: "/alternatives/", label: `全部 ${products.length} 款` }}
      >
        <ProductGrid products={known.flatMap((slug) => products.find((p) => p.slug === slug) ?? [])} />
      </Section>

      <div className="page-x py-5 sm:py-7">
        <LeadFeatures features={leadFeatures} />
      </div>

      <Section
        title="多處推薦、裝了就能用"
        description="同時被 HelloGitHub、阮一峰週刊或 OpenAlternative 推薦，且可直接安裝的電腦與手機軟體。"
        more={{ href: "/rank/recommended/", label: "完整排行榜" }}
      >
        <AppGrid
          apps={mostRecommended}
          note={(app) => {
            const names = [...new Set(app.sources.map((s) => sourceLabels[s.source]))];
            return `${names.join("、")} · ${starsText(app.stars)}`;
          }}
        />
      </Section>

      <Section title="常用必備工具" more={{ href: "/apps/", label: `全部 ${summaries.length} 套` }}>
        <AppGrid apps={everyday.flatMap((id) => summaries.find((a) => a.id === id) ?? [])} />
      </Section>

      <Section title="依用途瀏覽">
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {categories.map((id) => {
            const Icon = categoryIcons[id];
            return (
              <li key={id}>
                <Link
                  href={`/apps/?category=${id}`}
                  prefetch={false}
                  className="flex min-h-13 items-center gap-3 rounded-xl bg-muted px-4 font-bold transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:text-[17px]"
                >
                  <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{categoryLabels[id]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
