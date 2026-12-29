"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Choice } from "@/components/site/choice";
import { Link, useI18n } from "@/components/site/lang";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { searchApps } from "@/lib/catalog/search";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type AppSummary,
  type CategoryId,
  type PlatformId,
  type SourceId,
  type Tag,
} from "@/lib/catalog/types";
import { useDevice } from "@/lib/device";
import { plural } from "@/lib/i18n";
import { byRecommended } from "@/lib/recommended";
import { useIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

const PAGE = 60;
const COLLAPSED_CATEGORIES = 8;
const DEPTH_KEY = "finalstore:apps-depth";

const sorts = {
  stars: { en: "Most stars", zh: "最多星" },
  recommended: { en: "Most recommended", zh: "最多推薦" },
  updated: { en: "Recently updated", zh: "最近更新" },
  added: { en: "Newly added", zh: "最新收錄" },
  name: { en: "Name", zh: "名稱" },
} as const;
type Sort = keyof typeof sorts;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

function readSavedDepth(key: string): number {
  if (typeof window === "undefined") return PAGE;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(DEPTH_KEY) ?? "null") as {
      key?: string;
      count?: number;
    } | null;
    if (parsed?.key === key && typeof parsed.count === "number" && parsed.count >= PAGE) {
      return parsed.count;
    }
  } catch {
    // Ignore storage errors.
  }
  return PAGE;
}

/** Filters live in the address, so a filtered list can be shared and survives going back. */
export function AppBrowser({
  top,
  total,
  tags,
  platforms,
  categories,
  sources,
}: {
  /** The first page of the plain list, shown until the full catalog has loaded. */
  top: AppSummary[];
  total: number;
  tags: Tag[];
  platforms: PlatformId[];
  categories: CategoryId[];
  sources: SourceId[];
}) {
  const { lang, t, L } = useI18n();
  const params = useSearchParams();
  const device = useDevice();
  const { index, failed, retry } = useIndex();
  const query = params.get("q") ?? "";
  const platform = pick<PlatformId>(params.get("platform"), PLATFORM_IDS);
  const category = pick<CategoryId>(params.get("category"), CATEGORY_IDS);
  const source = pick<SourceId>(params.get("source"), sources);
  const tag = tags.find((item) => item.id === params.get("tag")) ?? null;
  const language = params.get("language");
  const sort = pick<Sort>(params.get("sort"), Object.keys(sorts) as Sort[]);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  };

  const filtered = Boolean(query || platform || category || source || tag || language);
  const clear = () =>
    set({ q: null, platform: null, category: null, source: null, tag: null, language: null, sort: null });

  const baseMatches = useMemo(() => {
    if (!index) return null;
    let list = query.trim() ? searchApps(index.apps, index.products, query, index.tags) : index.apps;
    if (tag) list = list.filter((a) => a.tags.includes(tag.id));
    if (language) list = list.filter((a) => a.language === language);
    return list;
  }, [index, query, tag, language]);

  const counts = useMemo(() => {
    if (!baseMatches) return null;
    const matchOther = (a: AppSummary, skip: "platform" | "category" | "source") =>
      (skip === "platform" || !platform || a.platforms.includes(platform)) &&
      (skip === "category" || !category || a.category === category) &&
      (skip === "source" || !source || a.sources.some((s) => s.source === source));

    const pCounts = new Map<string, number>();
    const cCounts = new Map<string, number>();
    const sCounts = new Map<string, number>();

    for (const app of baseMatches) {
      if (matchOther(app, "platform")) {
        for (const p of app.platforms) pCounts.set(p, (pCounts.get(p) ?? 0) + 1);
      }
      if (matchOther(app, "category")) {
        cCounts.set(app.category, (cCounts.get(app.category) ?? 0) + 1);
      }
      if (matchOther(app, "source")) {
        const seen = new Set(app.sources.map((s) => s.source));
        for (const src of seen) sCounts.set(src, (sCounts.get(src) ?? 0) + 1);
      }
    }
    return { platform: pCounts, category: cCounts, source: sCounts };
  }, [baseMatches, platform, category, source]);

  const found = useMemo(() => {
    if (!baseMatches) return null;
    let list = baseMatches;
    if (platform) list = list.filter((a) => a.platforms.includes(platform));
    if (category) list = list.filter((a) => a.category === category);
    if (source) list = list.filter((a) => a.sources.some((s) => s.source === source));
    // With a query and no chosen order, keep the search's own relevance ranking.
    if (!sort && query.trim()) return list;
    return [...list].sort((a, b) => {
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      if (sort === "added") return b.addedAt.localeCompare(a.addedAt) || b.stars - a.stars;
      if (sort === "recommended") return byRecommended(a, b);
      if (sort === "name") return a.name.localeCompare(b.name, lang === "en" ? "en" : "zh-TW");
      return b.stars - a.stars;
    });
  }, [baseMatches, query, platform, category, source, sort, lang]);

  const list = found ?? (filtered || (sort && sort !== "stars") ? null : top);
  const key = [query, platform, category, source, tag?.id, language, sort].join("|");
  const [more, setMore] = useState<{ key: string; count: number }>(() => ({
    key,
    count: readSavedDepth(key),
  }));
  const count = more.key === key ? more.count : readSavedDepth(key);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(DEPTH_KEY, JSON.stringify({ key, count }));
    } catch {
      // Ignore storage errors.
    }
  }, [key, count]);

  const orderedPlatforms = useMemo(() => {
    if (!device || !platforms.includes(device)) return platforms;
    return [device, ...platforms.filter((p) => p !== device)];
  }, [platforms, device]);

  const suggestions = useMemo(() => {
    if (!found || found.length > 0 || !counts) return [];
    const out: { label: string; apply: () => void }[] = [];
    if (platform) {
      const without =
        baseMatches?.filter(
          (a) => (!category || a.category === category) && (!source || a.sources.some((s) => s.source === source)),
        ).length ?? 0;
      if (without > 0) out.push({ label: t(`Any platform (${without})`, `不限平台（${without} 個）`), apply: () => set({ platform: null }) });
    }
    if (category) {
      const without =
        baseMatches?.filter(
          (a) => (!platform || a.platforms.includes(platform)) && (!source || a.sources.some((s) => s.source === source)),
        ).length ?? 0;
      if (without > 0) out.push({ label: t(`Any purpose (${without})`, `不限用途（${without} 個）`), apply: () => set({ category: null }) });
    }
    if (source) {
      const without =
        baseMatches?.filter((a) => (!platform || a.platforms.includes(platform)) && (!category || a.category === category))
          .length ?? 0;
      if (without > 0) out.push({ label: t(`Any source (${without})`, `不限推薦來源（${without} 個）`), apply: () => set({ source: null }) });
    }
    return out;
  }, [found, counts, platform, category, source, baseMatches, t]);

  const hiddenCategorySelected = category !== null && categories.indexOf(category) >= COLLAPSED_CATEGORIES;
  const categoriesExpanded = showAllCategories || hiddenCategorySelected;

  return (
    <div className="page-x py-4">
      <div className="grid gap-3.5 rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <InputGroup className="h-11 min-w-60 flex-1 rounded-xl border-input bg-background pl-1.5 shadow-2xs sm:max-w-lg">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="app-query"
              type="search"
              aria-label={t("Search apps", "搜尋軟體")}
              placeholder={t(
                "Search by name, task, or the app you want to replace…",
                "搜尋名稱、用途，或想換掉的付費軟體（如 Notion、剪片、修圖）…",
              )}
              className="text-[15px]!"
              value={query}
              onChange={(e) => set({ q: e.target.value })}
            />
          </InputGroup>

          <Choice
            label={t("Recommended by", "推薦來源")}
            all={t("Any source", "所有推薦來源")}
            value={source}
            onChange={(v) => set({ source: v })}
            options={sources.map((id) => ({
              value: id,
              label: L.source[id],
              count: counts?.source.get(id),
            }))}
            className="bg-background ring-1 ring-border/75"
          />
        </div>

        <FilterRow
          label={t("Platform", "平台")}
          value={platform}
          onChange={(v) => set({ platform: v })}
          options={orderedPlatforms.map((p) => ({
            id: p,
            text: L.platform[p],
            count: counts?.platform.get(p),
            dot: p === device,
          }))}
        />

        <FilterRow
          label={t("Purpose", "用途")}
          value={category}
          onChange={(v) => set({ category: v })}
          options={categories.map((c) => ({
            id: c,
            text: L.category[c],
            count: counts?.category.get(c),
          }))}
          desktopLimit={categoriesExpanded ? undefined : COLLAPSED_CATEGORIES}
          toggleMore={
            categories.length > COLLAPSED_CATEGORIES && !hiddenCategorySelected
              ? {
                  expanded: showAllCategories,
                  total: categories.length,
                  onToggle: () => setShowAllCategories((v) => !v),
                }
              : undefined
          }
        />
      </div>

      <div className="mt-6 mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p aria-live="polite" className="mr-1 text-xl font-extrabold tabular-nums">
            {found || list
              ? t(plural(found?.length ?? total, "app"), `${found?.length ?? total} 個軟體`)
              : t("Filtering…", "正在篩選…")}
          </p>
          {tag && <Chosen label={t(`Tag: ${tag.label}`, `標籤：${tag.label}`)} onRemove={() => set({ tag: null })} />}
          {language && <Chosen label={t(`Language: ${language}`, `語言：${language}`)} onRemove={() => set({ language: null })} />}
          {source && <Chosen label={L.source[source]} onRemove={() => set({ source: null })} />}
          {filtered && (
            <Button variant="ghost" className="h-9 rounded-full px-3 text-[14px]" onClick={clear}>
              <XIcon className="size-3.5" />
              {t("Clear filters", "清除條件")}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!filtered && (
            <Link
              href="/tags/"
              className="text-[15px] font-semibold text-primary underline-offset-4 hover:underline max-sm:hidden"
            >
              {t("Browse tags and languages", "依標籤或語言找")}
            </Link>
          )}
          <Choice
            label={t("Sort", "排序")}
            all={query.trim() ? t("Best match", "最相關") : undefined}
            prefix={t("Sort: ", "排序：")}
            highlightActive={false}
            value={sort ?? (query.trim() ? null : "stars")}
            onChange={(v) => set({ sort: v })}
            options={(Object.keys(sorts) as Sort[]).map((id) => ({ value: id, label: sorts[id][lang] }))}
            className="h-10 bg-muted px-3 font-semibold hover:bg-accent"
          />
        </div>
      </div>

      {!list ? (
        failed ? (
          <div role="status" className="py-10 text-center text-muted-foreground">
            {t("The apps could not load. Check your connection.", "軟體資料載入失敗，請檢查網路。")}
            <Button variant="secondary" className="ml-3 h-11 rounded-full px-5" onClick={retry}>
              {t("Try again", "再試一次")}
            </Button>
          </div>
        ) : (
          <div
            role="status"
            aria-label={t("Loading apps", "正在載入軟體清單")}
            className="-mx-3 grid gap-x-6 gap-y-2 py-2 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3.5 p-3">
                <Skeleton className="size-15 shrink-0 rounded-[22%]" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3.5 w-full max-w-56" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
            ))}
          </div>
        )
      ) : list.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("No apps match", "沒有符合的軟體")}</EmptyTitle>
            <EmptyDescription>
              {suggestions.length > 0
                ? t("Remove one of the filters to see results, or try other words.", "放寬其中一個條件就能看到結果，或換個說法搜尋。")
                : t(
                    "Try other words. If you know an open-source app that belongs here, please suggest it.",
                    "換個關鍵字再試試；知道有哪個開源軟體該收錄，也可以推薦給我們。",
                  )}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <Button key={s.label} variant="secondary" className="h-11 rounded-full px-4 font-bold" onClick={s.apply}>
                  {s.label}
                </Button>
              ))}
              <Button className="h-11 rounded-full px-5 font-bold" onClick={clear}>
                {t("All apps", "看全部軟體")}
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      ) : (
        <AppGrid
          lang={lang}
          apps={list.slice(0, count)}
          note={
            sort === "recommended"
              ? (app) => L.list([...new Set(app.sources.map((s) => L.source[s.source]))])
              : sort === "added"
                ? (app) => t(`Added ${L.date(app.addedAt)}`, `${L.date(app.addedAt)} 收錄`)
                : sort === "updated"
                  ? (app) => [app.version, L.date(app.updatedAt)].filter(Boolean).join(t(" · ", "，"))
                  : undefined
          }
        />
      )}

      {found && found.length > PAGE && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="flex w-full max-w-xs flex-col items-center gap-1.5">
            <p className="text-[13px] font-semibold text-muted-foreground tabular-nums">
              {t(
                `Showing ${Math.min(count, found.length)} of ${found.length}`,
                `已顯示 ${Math.min(count, found.length)} / ${found.length} 套軟體`,
              )}
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${Math.min(100, (count / found.length) * 100)}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {found.length > count && (
              <Button
                variant="secondary"
                className="h-11 rounded-full px-6 text-[15px] font-bold"
                onClick={() => setMore({ key, count: count + PAGE })}
              >
                {t(
                  `Show ${Math.min(PAGE, found.length - count)} more`,
                  `再顯示 ${Math.min(PAGE, found.length - count)} 個`,
                )}
              </Button>
            )}
            {count > PAGE && (
              <Button
                variant="ghost"
                className="h-11 rounded-full px-4 text-[15px]"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                <ArrowUpIcon aria-hidden className="size-4" />
                {t("Back to top", "回到頂部")}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Chosen({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { t } = useI18n();
  return (
    <Button
      variant="secondary"
      className="h-9 rounded-full bg-primary-soft px-3.5 text-[14px] font-bold text-primary hover:bg-primary-soft/75"
      onClick={onRemove}
      aria-label={t(`Remove “${label}”`, `取消「${label}」`)}
    >
      {label}
      <XIcon className="size-3.5" />
    </Button>
  );
}

function FilterRow({
  label,
  value,
  onChange,
  options,
  desktopLimit,
  toggleMore,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  options: { id: string; text: string; count?: number; dot?: boolean }[];
  desktopLimit?: number;
  toggleMore?: { expanded: boolean; total: number; onToggle: () => void };
}) {
  const { t } = useI18n();
  return (
    <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
      <span className={cn("text-[14px] font-bold text-muted-foreground sm:pt-1.5", t("sm:w-16", "sm:w-8"))}>{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <ToggleGroup
          aria-label={label}
          value={value ? [value] : []}
          onValueChange={(v) => onChange((v[0] as string | undefined) ?? null)}
          className="-mx-4 w-[calc(100%+2rem)] flex-nowrap overflow-x-auto rounded-none px-4 py-0.5 [mask-image:linear-gradient(to_right,black_90%,transparent)] sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 sm:[mask-image:none]"
          spacing={1.5}
        >
          {options.map((opt, idx) => {
            const active = value === opt.id;
            const empty = opt.count === 0 && !active;
            const hideOnDesktop = desktopLimit !== undefined && idx >= desktopLimit;
            return (
              <ToggleGroupItem
                key={opt.id}
                value={opt.id}
                className={cn(
                  "h-9 shrink-0 gap-1.5 rounded-full bg-background px-3.5 text-[14px] font-semibold ring-1 ring-border/75 transition-colors hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:ring-primary",
                  empty && "opacity-45",
                  hideOnDesktop && "sm:hidden",
                )}
              >
                {opt.dot && (
                  <span
                    aria-hidden
                    title={t("Your system", "你目前使用的系統")}
                    className={cn("size-2 rounded-full", active ? "bg-primary-foreground" : "bg-emerald-500")}
                  />
                )}
                <span>{opt.text}</span>
                {opt.count !== undefined && (
                  <span
                    className={cn(
                      "text-[13px] font-medium tabular-nums",
                      active ? "text-primary-foreground/85" : "text-muted-foreground",
                    )}
                  >
                    {opt.count}
                  </span>
                )}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
        {toggleMore && (
          <button
            type="button"
            onClick={toggleMore.onToggle}
            className="hidden h-9 items-center gap-1 rounded-full px-3 text-[13.5px] font-bold text-primary transition-colors hover:bg-primary-soft sm:inline-flex"
          >
            {toggleMore.expanded ? (
              <>
                {t("Show less", "收合")} <ChevronUpIcon aria-hidden className="size-4" />
              </>
            ) : (
              <>
                {t(`All ${toggleMore.total} purposes`, `展開全部 ${toggleMore.total} 類`)} <ChevronDownIcon aria-hidden className="size-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
