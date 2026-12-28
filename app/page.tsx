import Link from "next/link";
import { ArrowLeftRightIcon, ShuffleIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Elsewhere } from "@/components/site/elsewhere";
import { LeadFeatures, MoreFeatures } from "@/components/site/featured";
import { ProductGrid } from "@/components/site/product-card";
import { SearchButton } from "@/components/site/search";
import { Section } from "@/components/site/section";
import { getProducts, getRecentlyRecommended, getRecentlyUpdated, getRising, getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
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

const quickPicks = ["notion", "photoshop", "1password", "microsoft-office", "adobe-acrobat", "teamviewer"];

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
  const quickProducts = quickPicks.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);

  return (
    <>
      <div className="page-x pt-6 pb-2 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="text-[32px] leading-tight font-extrabold sm:text-[42px]">值得一裝的開源軟體</h1>
            <p className="mt-1.5 text-[16px] text-muted-foreground sm:text-[17px]">
              精選 <strong className="font-bold text-foreground tabular-nums">{summaries.length}</strong>{" "}
              套持續維護的免費開源軟體，可接手{" "}
              <strong className="font-bold text-foreground tabular-nums">{products.length}</strong> 款常見付費軟體。
            </p>
          </div>
          <Link
            href="/explore/"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-primary-soft px-6 text-base font-bold text-primary transition-colors outline-none hover:bg-primary-soft/75 focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:w-full"
          >
            <ShuffleIcon aria-hidden className="size-5" />
            隨機探索
          </Link>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <SearchButton
            placeholder="輸入想換掉的付費軟體或用途（例如 Notion、相簿、剪片、PDF）…"
            className="min-h-13 w-full max-w-2xl rounded-2xl border border-border/80 bg-muted/70 px-4 text-base shadow-2xs hover:bg-accent/75"
          />
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="mr-1 inline-flex items-center gap-1 font-medium text-muted-foreground">
              <ArrowLeftRightIcon aria-hidden className="size-3.5" />
              熱門替代：
            </span>
            {quickProducts.map((p) => (
              <Link
                key={p.slug}
                href={`/alternatives/${p.slug}/`}
                prefetch={false}
                className="inline-flex h-8 items-center rounded-full bg-muted px-3 text-[13px] font-semibold text-foreground/90 transition-colors hover:bg-primary-soft hover:text-primary"
              >
                {p.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-6">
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
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {categories.map((c) => {
            const Icon = categoryIcons[c.id];
            return (
              <li key={c.id}>
                <Link
                  href={`/apps/?category=${c.id}`}
                  prefetch={false}
                  className="group flex min-h-15 items-center justify-between gap-2.5 rounded-2xl border border-border/60 bg-muted/65 px-3.5 py-2.5 font-bold transition-colors outline-none hover:border-primary/30 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:px-4 sm:text-[16.5px]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition-transform group-hover:scale-105">
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <span className="truncate">{categoryLabels[c.id]}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">{c.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="還想找更多？" description="這些網站也常介紹開源軟體。">
        <Elsewhere />
      </Section>
    </>
  );
}
