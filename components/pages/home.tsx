import { Link } from "@/components/site/lang";
import { ArrowLeftRightIcon, ShuffleIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { LeadFeatures } from "@/components/site/featured";
import { ProductGrid } from "@/components/site/product-card";
import { SearchButton } from "@/components/site/search";
import { Section } from "@/components/site/section";
import { getProducts, getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS, type Lang } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
import { everyday, leadFeatures } from "@/lib/features";
import { isReadyToUse } from "@/lib/get-action";
import { i18n, pageMetadata } from "@/lib/i18n";
import { byRecommended } from "@/lib/recommended";
import { site } from "@/lib/site";

export const homeMetadata = (lang: Lang) =>
  pageMetadata(lang, "/", { title: { absolute: site.title[lang] }, description: site.description[lang] });

/** Products most people know. */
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

export function HomePage({ lang }: { lang: Lang }) {
  const { t, L } = i18n(lang);
  const products = getProducts(lang);
  const summaries = getSummaries(lang);
  const strong = (n: number) => <strong className="font-bold text-foreground tabular-nums">{n}</strong>;
  // Keep home-page recommendations focused on apps ordinary visitors can directly install or open.
  const mostRecommended = summaries
    .filter((app) => isReadyToUse(app) && app.sources.length > 0)
    .sort(byRecommended)
    .slice(0, 9);
  const categories = CATEGORY_IDS.map((id) => ({
    id,
    count: summaries.filter((a) => a.category === id).length,
  })).filter((c) => c.count > 0);
  const quickProducts = quickPicks.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);

  return (
    <>
      <div className="page-x pt-7 pb-3 sm:pt-9">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="text-[32px] leading-tight font-extrabold sm:text-[42px]">{t("What do you want to replace?", "你想換掉哪個軟體？")}</h1>
            <p className="mt-1.5 text-[16px] text-muted-foreground sm:text-[17px]">
              {t(
                <>
                  {strong(summaries.length)} free, maintained open-source apps that can take over from{" "}
                  {strong(products.length)} commercial ones.
                </>,
                <>
                  精選 {strong(summaries.length)} 套持續維護的免費開源軟體，可接手 {strong(products.length)} 款常見付費軟體。
                </>,
              )}
            </p>
          </div>
          <Link
            href="/explore/"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-primary-soft px-6 text-base font-bold text-primary transition-colors outline-none hover:bg-primary-soft/75 focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:w-full"
          >
            <ShuffleIcon aria-hidden className="size-5" />
            {t("Surprise me", "隨機探索")}
          </Link>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <SearchButton
            placeholder={t(
              "Type an app or a task: Notion, photo library, video editor, PDF…",
              "輸入想換掉的付費軟體或用途（例如 Notion、相簿、剪片、修圖、PDF）…",
            )}
            className="min-h-13 w-full max-w-2xl rounded-2xl border border-input bg-muted/60 px-4 text-base shadow-2xs hover:bg-accent/75"
          />
          <div className="flex flex-wrap items-center gap-1.5 text-[14px]">
            <span className="mr-1 inline-flex items-center gap-1 font-medium text-muted-foreground">
              <ArrowLeftRightIcon aria-hidden className="size-3.5" />
              {t("Popular:", "熱門替代：")}
            </span>
            {quickProducts.map((p) => (
              <Link
                key={p.slug}
                href={`/alternatives/${p.slug}/`}
                prefetch={false}
                className="inline-flex h-8 items-center rounded-full bg-muted px-3 text-[13px] font-bold text-foreground/90 transition-colors hover:bg-primary-soft hover:text-primary"
              >
                {p.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <Section
        title={t("Start from an app you use", "從你在用的軟體找")}
        description={t(
          "Pick a paid or closed app and see which open-source ones can take over.",
          "選一套付費或封閉的軟體，看看有哪些開源的可以接手。",
        )}
        more={{ href: "/alternatives/", label: t(`All ${products.length}`, `看全部 ${products.length} 款`) }}
      >
        <ProductGrid lang={lang} products={known.flatMap((slug) => products.find((p) => p.slug === slug) ?? [])} />
      </Section>

      <div className="page-x py-5 sm:py-7">
        <LeadFeatures lang={lang} features={leadFeatures(lang)} />
      </div>

      <Section
        title={t("Widely recommended, ready to use", "多處推薦、裝了就能用")}
        description={t(
          "Apps you can install right away, picked by several lists and newsletters.",
          "同時被 HelloGitHub、阮一峰週刊或 OpenAlternative 推薦，且可直接安裝的電腦與手機軟體。",
        )}
        more={{ href: "/rank/recommended/", label: t("Full ranking", "看完整排行榜") }}
      >
        <AppGrid
          lang={lang}
          apps={mostRecommended}
          note={(app) => {
            const names = [...new Set(app.sources.map((s) => L.source[s.source]))];
            return `${L.list(names)} · ${L.stars(app.stars)}`;
          }}
        />
      </Section>

      <Section
        title={t("Everyday essentials", "常用必備工具")}
        more={{ href: "/apps/", label: t(`All ${summaries.length} apps`, `看全部 ${summaries.length} 套`) }}
      >
        <AppGrid lang={lang} apps={everyday.flatMap((id) => summaries.find((a) => a.id === id) ?? [])} />
      </Section>

      <Section title={t("Browse by purpose", "依用途找")}>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {categories.map((c) => {
            const Icon = categoryIcons[c.id];
            return (
              <li key={c.id}>
                <Link
                  href={`/apps/?category=${c.id}`}
                  prefetch={false}
                  className="group flex h-full min-h-15 items-center justify-between gap-2.5 rounded-2xl border border-border/60 bg-muted/65 px-3 py-2.5 font-bold transition-colors outline-none hover:border-primary/35 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:px-4 sm:text-[16.5px]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition-transform sm:size-9 group-hover:scale-105">
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <span className="min-w-0 leading-tight max-sm:text-[14px]">
                      {L.category[c.id]}
                      <span className="mt-0.5 block text-[13px] font-semibold text-muted-foreground tabular-nums sm:hidden">
                        {c.count}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-[14px] max-sm:hidden font-semibold text-muted-foreground tabular-nums">{c.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
