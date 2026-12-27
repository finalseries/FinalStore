import Link from "next/link";
import { ShuffleIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Elsewhere } from "@/components/site/elsewhere";
import { LeadFeatures, MoreFeatures } from "@/components/site/featured";
import { ProductGrid } from "@/components/site/product-card";
import { SearchButton } from "@/components/site/search";
import { Section } from "@/components/site/section";
import { getProducts, getRecentlyRecommended, getRecentlyUpdated, getRising, getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { everyday, leadFeatures, moreFeatures } from "@/lib/features";
import { categoryLabels, formatDate, starsText } from "@/lib/labels";
import { byRecommended, sourceCount } from "@/lib/recommended";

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
  const recommended = getRecentlyRecommended(9);
  const mostRecommended = [...summaries].sort(byRecommended).slice(0, 9);
  const rising = getRising(9);
  // Without a release, updatedAt is only the last push, which is not a new version.
  const released = getRecentlyUpdated(Infinity)
    .filter((app) => app.version)
    .slice(0, 9);
  const categories = CATEGORY_IDS.map((id) => ({
    id,
    count: summaries.filter((a) => a.category === id).length,
  })).filter((c) => c.count > 0);

  return (
    <>
      <div className="page-x pt-6 pb-2 sm:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <h1 className="text-[32px] leading-tight font-extrabold sm:text-[40px]">值得一裝的開源軟體</h1>
          <SearchButton className="mt-4 w-full md:hidden" />
          <Link
            href="/explore/"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-primary-soft px-6 text-base font-bold text-primary outline-none hover:bg-primary-soft/70 focus-visible:ring-3 focus-visible:ring-ring/50 max-md:mt-3 max-md:w-full"
          >
            <ShuffleIcon aria-hidden className="size-5" />
            隨機探索
          </Link>
        </div>
        <div className="mt-5">
          <LeadFeatures features={leadFeatures} />
        </div>
      </div>

      <Section
        title="最多人推薦"
        description="同時被好幾份清單和週刊推薦的軟體。"
        more={{ href: "/rank/recommended/", label: "看排行榜" }}
      >
        <AppGrid apps={mostRecommended} note={(app) => `${sourceCount(app)} 個來源推薦，${starsText(app.stars)}`} />
      </Section>

      <Section title="常用工具" more={{ href: "/apps/", label: `看全部 ${summaries.length} 套` }}>
        <AppGrid apps={everyday.flatMap((id) => summaries.find((a) => a.id === id) ?? [])} />
      </Section>

      <Section
        title="從你在用的軟體找"
        description="選一套付費或封閉的軟體，看看有哪些開源的可以接手。"
        more={{ href: "/alternatives/", label: `看全部 ${products.length} 款` }}
      >
        <ProductGrid products={known.flatMap((slug) => products.find((p) => p.slug === slug) ?? [])} />
      </Section>

      {moreFeatures.length > 0 && (
        <Section title="看影片、修影片、畫零件">
          <MoreFeatures features={moreFeatures} />
        </Section>
      )}

      {recommended.length > 0 && (
        <Section title="中文社群最近推薦" description="出現在 HelloGitHub 月刊裡的軟體，從最新一期排起。">
          <AppGrid apps={recommended} note={(app) => app.sources.find((s) => s.source === "hellogithub")?.label} />
        </Section>
      )}

      {rising ? (
        <Section
          title="這週竄升最快"
          description="過去 7 天增加的 GitHub 星數。"
          more={{ href: "/rank/rising/", label: "看排行榜" }}
        >
          <AppGrid apps={rising} note={(app) => `一週增加 ${starsText(app.starsWeek ?? 0)}`} />
        </Section>
      ) : (
        <Section title="剛發布新版" more={{ href: "/rank/updated/", label: "看更多" }}>
          <AppGrid
            apps={released}
            note={(app) => [app.version, formatDate(app.updatedAt)].filter(Boolean).join("，")}
          />
        </Section>
      )}

      <Section title="依用途找">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/apps/?category=${c.id}`}
                prefetch={false}
                className="flex min-h-14 items-center justify-between gap-2 rounded-xl bg-muted px-4 font-bold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:px-5 sm:text-[17px]"
              >
                {categoryLabels[c.id]}
                <span className="text-[15px] font-medium text-muted-foreground tabular-nums">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="還想找更多？" description="這些網站也常介紹開源軟體。">
        <Elsewhere />
      </Section>
    </>
  );
}
