"use client";

import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { Choice } from "@/components/site/choice";
import { ProductCardView, type ProductCardData } from "@/components/site/product-card-view";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { searchProducts } from "@/lib/catalog/search";
import type { Product } from "@/lib/catalog/types";

export function AlternativesBrowser({ items }: { items: ProductCardData[] }) {
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string | null>(null);

  const groups = useMemo(() => {
    const rules: [string, RegExp][] = [
      ["筆記與文件", /筆記|文件|文書|PDF|大綱|白板|寫作/],
      ["設計與修圖", /修圖|繪圖|設計|3D|CAD|向量|排版|字型|影像/],
      ["影音與相簿", /影片|剪輯|音樂|相簿|播放|直播|錄影|音訊/],
      ["雲端與備份", /雲端|同步|備份|網盤|硬碟|檔案|壓縮/],
      ["密碼與安全", /密碼|驗證|VPN|防火牆|防毒|安全|隱私/],
      ["遠端與通訊", /遠端|通訊|聊天|會議|郵件|信箱/],
      ["AI 與開發", /AI|程式|編輯器|終端|資料庫|API|Git/],
    ];
    return rules
      .map(([label, rx]) => ({
        label,
        count: items.filter((p) => rx.test(p.kind) || rx.test(p.name)).length,
        rx,
      }))
      .filter((g) => g.count > 0);
  }, [items]);

  const filtered = useMemo(() => {
    const group = groups.find((g) => g.label === activeGroup);
    const base = group ? items.filter((p) => group.rx.test(p.kind) || group.rx.test(p.name)) : items;
    if (!query.trim()) return base;
    // Reuse searchProducts relevance + spoken synonyms (e.g. "剪片", "修圖", "網盤").
    const asProducts: Product[] = base.map((item) => ({
      slug: item.slug,
      name: item.name,
      kind: item.kind,
      aliases: [...item.aliases, ...item.previewApps.map((a) => a.name)],
      appIds: Array.from({ length: item.totalCount }, (_, i) => String(i)),
    }));
    const bySlug = new Map(base.map((item) => [item.slug, item]));
    return searchProducts(asProducts, query).flatMap((p) => bySlug.get(p.slug) ?? []);
  }, [items, query, activeGroup, groups]);

  return (
    <div className="page-x py-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <InputGroup className="h-11 min-w-60 flex-1 rounded-xl border-input bg-background pl-1.5 sm:max-w-md">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="搜尋付費或封閉軟體"
            placeholder="搜尋付費軟體或用途（例如 Adobe、Notion、剪片、雲端相簿）…"
            className="text-[15px]!"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </InputGroup>

        <Choice
          label="類別"
          all="所有類別"
          value={activeGroup}
          onChange={setActiveGroup}
          options={groups.map((g) => ({ value: g.label, label: g.label, count: g.count }))}
        />

        {(query || activeGroup) && (
          <Button
            variant="ghost"
            className="h-10 rounded-xl px-3 text-[14px] text-muted-foreground"
            onClick={() => {
              setQuery("");
              setActiveGroup(null);
            }}
          >
            <XIcon className="size-3.5" />
            清除
          </Button>
        )}

        <p aria-live="polite" className="ml-auto text-[15px] font-medium text-muted-foreground tabular-nums max-sm:hidden">
          {filtered.length} 款軟體
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-muted px-6 py-12 text-center">
          <p className="text-lg font-bold">找不到「{query || activeGroup}」對應的付費軟體</p>
          <p className="mt-1 text-muted-foreground">試試輸入用途關鍵字（如「筆記」、「修圖」、「密碼」），或清除篩選條件。</p>
          <Button
            variant="secondary"
            className="mt-4 h-11 rounded-xl bg-background px-5 font-bold"
            onClick={() => {
              setQuery("");
              setActiveGroup(null);
            }}
          >
            顯示全部 {items.length} 款
          </Button>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <li key={item.slug} className="min-w-0">
              <ProductCardView item={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
