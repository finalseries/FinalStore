"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowUpIcon, ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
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
import { categoryLabels, formatDate, platformLabels, sourceLabels } from "@/lib/labels";
import { byRecommended } from "@/lib/recommended";
import { useIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

const PAGE = 60;
const COLLAPSED_CATEGORIES = 8;

const sorts = {
  stars: "最多星",
  recommended: "最多推薦",
  updated: "最近更新",
  added: "最新收錄",
  name: "名稱",
} as const;
type Sort = keyof typeof sorts;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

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
  const params = useSearchParams();
  const { index, failed, retry } = useIndex();
  const query = params.get("q") ?? "";
  const platform = pick<PlatformId>(params.get("platform"), PLATFORM_IDS);
  const category = pick<CategoryId>(params.get("category"), CATEGORY_IDS);
  const source = pick<SourceId>(params.get("source"), sources);
  const tag = tags.find((t) => t.id === params.get("tag")) ?? null;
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
    const matchOther = (
      a: AppSummary,
      skip: "platform" | "category" | "source",
    ) =>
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
    // With a query and no chosen order, keep the search's own ranking.
    if (!sort && query.trim()) return list;
    return [...list].sort((a, b) => {
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      if (sort === "added") return b.addedAt.localeCompare(a.addedAt) || b.stars - a.stars;
      if (sort === "recommended") return byRecommended(a, b);
      if (sort === "name") return a.name.localeCompare(b.name, "zh-TW");
      return b.stars - a.stars;
    });
  }, [baseMatches, query, platform, category, source, sort]);

  // The plain list is already in the page, so it can show before the catalog arrives.
  const list = found ?? (filtered || (sort && sort !== "stars") ? null : top);
  const key = [query, platform, category, source, tag?.id, language, sort].join("|");
  const [more, setMore] = useState({ key, count: PAGE });
  const count = more.key === key ? more.count : PAGE;

  const hiddenCategorySelected =
    category !== null && categories.indexOf(category) >= COLLAPSED_CATEGORIES;
  const categoriesExpanded = showAllCategories || hiddenCategorySelected;
  const desktopCategories = categoriesExpanded ? categories : categories.slice(0, COLLAPSED_CATEGORIES);

  return (
    <div className="page-x py-5">
      <div className="grid gap-4 rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
        <InputGroup className="h-12 max-w-xl rounded-xl border-border/70 bg-background pl-1.5 shadow-2xs">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="app-query"
            type="search"
            aria-label="搜尋軟體"
            placeholder="名稱、用途，或想換掉的付費軟體…"
            className="text-base!"
            value={query}
            onChange={(e) => set({ q: e.target.value })}
          />
        </InputGroup>
        <Filter
          label="平台"
          value={platform}
          onChange={(v) => set({ platform: v })}
          options={platforms.map((p) => [p, platformLabels[p], counts?.platform.get(p)])}
        />
        <Filter
          label="用途"
          value={category}
          onChange={(v) => set({ category: v })}
          options={categories.map((c) => [c, categoryLabels[c], counts?.category.get(c)])}
          desktopLimit={categoriesExpanded ? undefined : desktopCategories.length}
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
        <Filter
          label="推薦"
          value={source}
          onChange={(v) => set({ source: v })}
          options={sources.map((id) => [id, sourceLabels[id], counts?.source.get(id)])}
        />
        <Filter
          label="排序"
          value={sort ?? (query.trim() ? null : "stars")}
          onChange={(v) => set({ sort: v })}
          options={Object.entries(sorts).map(([id, text]) => [id, text, undefined])}
        />
      </div>

      <div className="mt-7 mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p aria-live="polite" className="text-xl font-extrabold tabular-nums">
            {found ? `${found.length} 個軟體` : list ? `${total} 個軟體` : "正在篩選…"}
          </p>
          {tag && <Chosen label={`標籤：${tag.label}`} onRemove={() => set({ tag: null })} />}
          {language && <Chosen label={`語言：${language}`} onRemove={() => set({ language: null })} />}
        </div>
        {filtered ? (
          <Button variant="ghost" className="h-10 rounded-full px-3.5" onClick={clear}>
            <XIcon /> 清除全部條件
          </Button>
        ) : (
          <Link href="/tags/" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
            依標籤或程式語言找
          </Link>
        )}
      </div>

      {!list ? (
        failed ? (
          <div role="status" className="py-10 text-center text-muted-foreground">
            軟體資料載入失敗，請檢查網路。
            <Button variant="secondary" className="ml-3 h-11 rounded-full px-5" onClick={retry}>
              再試一次
            </Button>
          </div>
        ) : (
          <div
            role="status"
            aria-label="正在載入軟體清單"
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
            <EmptyTitle>沒有符合的軟體</EmptyTitle>
            <EmptyDescription>
              少選一個條件，或換個說法再搜尋。知道有哪個軟體該收錄，也可以
              <Link href="/submit/">推薦給我們</Link>。
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-11 rounded-full px-5" onClick={clear}>
              看全部軟體
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <AppGrid
          apps={list.slice(0, count)}
          note={
            sort === "recommended"
              ? (app) => [...new Set(app.sources.map((s) => sourceLabels[s.source]))].join("、")
              : sort === "added"
                ? (app) => `${formatDate(app.addedAt)} 收錄`
                : sort === "updated"
                  ? (app) => [app.version, formatDate(app.updatedAt)].filter(Boolean).join("，")
                  : undefined
          }
        />
      )}

      {found && found.length > PAGE && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="flex w-full max-w-xs flex-col items-center gap-1.5">
            <p className="text-xs font-semibold text-muted-foreground tabular-nums">
              已顯示 {Math.min(count, found.length)} / {found.length} 套軟體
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
                再顯示 {Math.min(PAGE, found.length - count)} 個
              </Button>
            )}
            {count > PAGE && (
              <Button
                variant="ghost"
                className="h-11 rounded-full px-4 text-[15px]"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                <ArrowUpIcon aria-hidden className="size-4" />
                回到頂部
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Chosen({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Button
      variant="secondary"
      className="h-9 rounded-full bg-primary-soft px-3.5 text-sm font-bold text-primary hover:bg-primary-soft/75"
      onClick={onRemove}
      aria-label={`取消「${label}」`}
    >
      {label}
      <XIcon className="size-3.5" />
    </Button>
  );
}

function Filter({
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
  options: (readonly [string, string, number | undefined])[];
  desktopLimit?: number;
  toggleMore?: { expanded: boolean; total: number; onToggle: () => void };
}) {
  return (
    <div className="grid gap-x-3 gap-y-1 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span className="pt-0 text-[14px] font-bold text-muted-foreground sm:pt-2">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <ToggleGroup
          aria-label={label}
          value={value ? [value] : []}
          onValueChange={(v) => onChange((v[0] as string | undefined) ?? null)}
          className="-mx-4 w-[calc(100%+2rem)] flex-nowrap overflow-x-auto rounded-none px-4 py-0.5 [mask-image:linear-gradient(to_right,black_90%,transparent)] sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 sm:[mask-image:none]"
          spacing={1.5}
        >
          {options.map(([id, text, cnt], idx) => {
            const active = value === id;
            const empty = cnt === 0 && !active;
            const hideOnDesktop = desktopLimit !== undefined && idx >= desktopLimit;
            return (
              <ToggleGroupItem
                key={id}
                value={id}
                className={cn(
                  "h-9 shrink-0 gap-1.5 rounded-full bg-background px-3.5 text-[14px] font-semibold ring-1 ring-border/75 transition-colors hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:ring-primary",
                  empty && "opacity-45",
                  hideOnDesktop && "sm:hidden",
                )}
              >
                <span>{text}</span>
                {cnt !== undefined && (
                  <span
                    className={cn(
                      "text-xs font-medium tabular-nums",
                      active ? "text-primary-foreground/85" : "text-muted-foreground",
                    )}
                  >
                    {cnt}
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
                收合 <ChevronUpIcon aria-hidden className="size-4" />
              </>
            ) : (
              <>
                全部 {toggleMore.total} 類 <ChevronDownIcon aria-hidden className="size-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
