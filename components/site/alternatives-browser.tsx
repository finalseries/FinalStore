"use client";

import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { useI18n } from "@/components/site/lang";
import { ProductCardView, type ProductCardData } from "@/components/site/product-card-view";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { searchProducts } from "@/lib/catalog/search";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function AlternativesBrowser({ items }: { items: ProductCardData[] }) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string | null>(null);

  const groups = useMemo(() => {
    const rules: [string, RegExp][] = [
      [
        t("Notes & documents", "筆記與文件"),
        t(/\bnotes?|note-|document|office|writing|PDF|outlin|whiteboard|word process/i, /筆記|文件|文書|PDF|大綱|白板|寫作/),
      ],
      [
        t("Design & photos", "設計與修圖"),
        t(/photo edit|image edit|drawing|design|illustrat|\b3D\b|CAD|vector|layout|font|raw/i, /修圖|繪圖|設計|3D|CAD|向量|排版|字型|影像/),
      ],
      [
        t("Video, music & albums", "影音與相簿"),
        t(/video|music|photo (library|storage|album)|playe|playback|stream|record|audio/i, /影片|剪輯|音樂|相簿|播放|直播|錄影|音訊/),
      ],
      [
        t("Cloud & backup", "雲端與備份"),
        t(/cloud|sync|backup|storage|\bfiles?\b|compress|archiv|disk/i, /雲端|同步|備份|網盤|硬碟|檔案|壓縮/),
      ],
      [
        t("Passwords & security", "密碼與安全"),
        t(/password|authentica|two-factor|VPN|firewall|antivirus|security|privacy|encrypt/i, /密碼|驗證|VPN|防火牆|防毒|安全|隱私/),
      ],
      [
        t("Remote access & chat", "遠端與通訊"),
        t(/remote|messag|chat|meeting|video call|e-?mail|inbox/i, /遠端|通訊|聊天|會議|郵件|信箱/),
      ],
      [
        t("AI & development", "AI 與開發"),
        t(/\bAI\b|cod(e|ing)|developer|programm|terminal|database|\bAPI\b|\bGit\b|language model/i, /AI|程式|編輯器|終端|資料庫|API|Git/),
      ],
    ];
    return rules
      .map(([label, rx]) => ({
        label,
        count: items.filter((p) => rx.test(p.kind) || rx.test(p.name)).length,
        rx,
      }))
      .filter((g) => g.count > 0);
  }, [items, t]);

  const filtered = useMemo(() => {
    const group = groups.find((g) => g.label === activeGroup);
    const base = group ? items.filter((p) => group.rx.test(p.kind) || group.rx.test(p.name)) : items;
    if (!query.trim()) return base;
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
      <div className="flex flex-col gap-3.5 rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <InputGroup className="h-12 max-w-xl flex-1 rounded-xl border-input bg-background pl-1.5 shadow-2xs">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label={t("Search paid or closed apps", "搜尋付費或封閉軟體")}
              placeholder={t(
                "Search an app or a task: Adobe, Notion, video editor…",
                "搜尋付費軟體或用途（例如 Adobe、Notion、剪片、修圖、雲端相簿）…",
              )}
              className="text-[15px]!"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </InputGroup>
          <p aria-live="polite" className="text-[14px] font-bold text-muted-foreground tabular-nums">
            {t(`${filtered.length} of ${items.length} apps`, `顯示 ${filtered.length} / ${items.length} 款軟體`)}
          </p>
        </div>

        <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <button
            type="button"
            onClick={() => setActiveGroup(null)}
            aria-pressed={activeGroup === null}
            className={cn(
              "h-9 shrink-0 rounded-full px-3.5 text-[14px] font-semibold ring-1 transition-colors",
              activeGroup === null
                ? "bg-primary text-primary-foreground ring-primary"
                : "bg-background text-foreground ring-border/75 hover:bg-accent",
            )}
          >
            {t("All", "全部")} {items.length}
          </button>
          {groups.map((g) => {
            const active = activeGroup === g.label;
            return (
              <button
                key={g.label}
                type="button"
                onClick={() => setActiveGroup(active ? null : g.label)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold ring-1 transition-colors",
                  active
                    ? "bg-primary text-primary-foreground ring-primary"
                    : "bg-background text-foreground ring-border/75 hover:bg-accent",
                )}
              >
                <span>{g.label}</span>
                <span className={cn("text-[13px] tabular-nums", active ? "text-primary-foreground/85" : "text-muted-foreground")}>
                  {g.count}
                </span>
              </button>
            );
          })}
          {(query || activeGroup) && (
            <Button
              variant="ghost"
              className="h-9 shrink-0 rounded-full px-3 text-[14px]"
              onClick={() => {
                setQuery("");
                setActiveGroup(null);
              }}
            >
              <XIcon className="size-3.5" />
              {t("Clear", "清除")}
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border px-6 py-12 text-center">
          <p className="text-lg font-bold">{t(`Nothing found for “${query || activeGroup}”`, `找不到「${query || activeGroup}」對應的付費軟體`)}</p>
          <p className="mt-1 text-muted-foreground">
            {t(
              "Try a task such as notes, photos or passwords, or clear the filters.",
              "試試輸入用途關鍵字（如「筆記」、「修圖」、「密碼」），或清除篩選條件。",
            )}
          </p>
          <Button
            variant="secondary"
            className="mt-4 h-11 rounded-full px-5 font-bold"
            onClick={() => {
              setQuery("");
              setActiveGroup(null);
            }}
          >
            {t(`Show all ${items.length}`, `顯示全部 ${items.length} 款`)}
          </Button>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <li key={item.slug} className="min-w-0">
              <ProductCardView lang={lang} item={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
