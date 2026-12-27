"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { searchApps } from "@/lib/catalog/search";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type AppSummary,
  type CategoryId,
  type PlatformId,
  type Product,
} from "@/lib/catalog/types";
import { categoryLabels, platformLabels } from "@/lib/labels";

const PAGE = 60;
const sorts = { stars: "最多星", updated: "最近更新", name: "名稱" } as const;
type Sort = keyof typeof sorts;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

/** Filters live in the address, so a filtered list can be shared and survives going back. */
export function AppBrowser({ apps, products }: { apps: AppSummary[]; products: Product[] }) {
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const platform = pick<PlatformId>(params.get("platform"), PLATFORM_IDS);
  const category = pick<CategoryId>(params.get("category"), CATEGORY_IDS);
  const sort = pick<Sort>(params.get("sort"), Object.keys(sorts) as Sort[]);

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  };

  const found = useMemo(() => {
    let list = query.trim() ? searchApps(apps, products, query) : apps;
    if (platform) list = list.filter((a) => a.platforms.includes(platform));
    if (category) list = list.filter((a) => a.category === category);
    // With a query and no chosen order, keep the search's own ranking.
    if (!sort && query.trim()) return list;
    return [...list].sort((a, b) =>
      sort === "updated"
        ? b.updatedAt.localeCompare(a.updatedAt)
        : sort === "name"
          ? a.name.localeCompare(b.name, "zh-TW")
          : b.stars - a.stars,
    );
  }, [apps, products, query, platform, category, sort]);

  const key = [query, platform, category, sort].join("|");
  const [more, setMore] = useState({ key, count: PAGE });
  const count = more.key === key ? more.count : PAGE;

  return (
    <div className="page-x py-5">
      <div className="grid gap-5">
        <InputGroup className="h-13 max-w-xl rounded-xl border-transparent bg-muted pl-1.5">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="app-query"
            type="search"
            aria-label="搜尋軟體"
            placeholder="名稱、用途，或想換掉的軟體"
            className="text-base!"
            value={query}
            onChange={(e) => set({ q: e.target.value })}
          />
        </InputGroup>
        <Filter
          label="平台"
          value={platform}
          onChange={(v) => set({ platform: v })}
          options={PLATFORM_IDS.filter((p) => apps.some((a) => a.platforms.includes(p))).map((p) => [p, platformLabels[p]])}
        />
        <Filter
          label="用途"
          value={category}
          onChange={(v) => set({ category: v })}
          options={CATEGORY_IDS.filter((c) => apps.some((a) => a.category === c)).map((c) => [c, categoryLabels[c]])}
        />
        <Filter
          label="排序"
          value={sort ?? (query.trim() ? null : "stars")}
          onChange={(v) => set({ sort: v })}
          options={Object.entries(sorts)}
        />
      </div>

      <div className="mt-8 mb-2 flex min-h-11 items-center justify-between gap-4">
        <p aria-live="polite" className="text-xl font-extrabold">
          {found.length} 個軟體
        </p>
        {(query || platform || category) && (
          <Button
            variant="ghost"
            className="h-11"
            onClick={() => set({ q: null, platform: null, category: null, sort: null })}
          >
            <XIcon /> 清除條件
          </Button>
        )}
      </div>

      {found.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>沒有符合的軟體</EmptyTitle>
            <EmptyDescription>少選一個條件，或換個說法再搜尋。</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-11 px-5" onClick={() => set({ q: null, platform: null, category: null, sort: null })}>
              看全部軟體
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <AppGrid apps={found.slice(0, count)} />
      )}
      {found.length > count && (
        <div className="mt-6 text-center">
          <Button variant="outline" className="h-12 px-6 text-base" onClick={() => setMore({ key, count: count + PAGE })}>
            再顯示 {Math.min(PAGE, found.length - count)} 個
          </Button>
        </div>
      )}
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  options: (readonly [string, string])[];
}) {
  return (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span className="pt-0 text-[15px] font-bold sm:pt-2">{label}</span>
      <ToggleGroup
        aria-label={label}
        value={value ? [value] : []}
        onValueChange={(v) => onChange((v[0] as string | undefined) ?? null)}
        className="-mx-[clamp(16px,4vw,40px)] w-auto flex-nowrap overflow-x-auto rounded-none px-[clamp(16px,4vw,40px)] py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0"
        spacing={1.5}
      >
        {options.map(([id, text]) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="h-10 rounded-full bg-muted px-4 text-[15px] font-medium hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
