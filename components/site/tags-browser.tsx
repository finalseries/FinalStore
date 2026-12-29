"use client";

import { Link, useI18n } from "@/components/site/lang";
import { useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";

import { Section } from "@/components/site/section";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

export interface TagLinkItem {
  href: string;
  label: string;
  count: number;
}

function Links({ items, weighted = false }: { items: TagLinkItem[]; weighted?: boolean }) {
  const { t } = useI18n();
  if (items.length === 0) {
    return <p className="text-muted-foreground">{t("Nothing matches this keyword.", "沒有符合關鍵字的項目。")}</p>;
  }
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const hot = weighted && item.count >= 35;
        const warm = weighted && !hot && item.count >= 15;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              prefetch={false}
              className={cn(
                "inline-flex items-center gap-2 rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
                hot
                  ? "min-h-11 bg-primary-soft px-4.5 text-[16px] font-extrabold text-primary ring-1 ring-primary/20 hover:bg-primary-soft/75"
                  : warm
                    ? "min-h-10.5 bg-muted px-4 text-[15px] font-bold text-foreground hover:bg-accent"
                    : "min-h-10 bg-muted/70 px-3.5 text-[14.5px] font-semibold text-foreground/90 hover:bg-accent",
              )}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  "text-xs font-semibold tabular-nums",
                  hot ? "text-primary/80" : "text-muted-foreground",
                )}
              >
                {item.count}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function TagsBrowser({ tags, languages }: { tags: TagLinkItem[]; languages: TagLinkItem[] }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filteredTags = useMemo(
    () => (q ? tags.filter((tag) => tag.label.toLowerCase().includes(q) || tag.href.toLowerCase().includes(q)) : tags),
    [tags, q],
  );
  const filteredLanguages = useMemo(
    () => (q ? languages.filter((l) => l.label.toLowerCase().includes(q)) : languages),
    [languages, q],
  );

  return (
    <>
      <div className="page-x pt-4">
        <InputGroup className="h-12 max-w-md rounded-xl border-border/70 bg-muted/50 pl-1.5">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label={t("Filter tags and languages", "篩選標籤或程式語言")}
            placeholder={t(
              `Filter ${tags.length} tags and ${languages.length} languages…`,
              `在 ${tags.length} 個標籤與 ${languages.length} 種語言中搜尋…`,
            )}
            className="text-base!"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </InputGroup>
      </div>

      <Section
        title={t(`Topics (${filteredTags.length})`, `主題標籤（${filteredTags.length}）`)}
        description={t("The number shows how many apps have the tag.", "數字愈大代表收錄的同主題軟體愈多。")}
      >
        <Links items={filteredTags} weighted />
      </Section>

      <Section title={t(
          `Programming languages (${filteredLanguages.length})`,
          `程式語言（${filteredLanguages.length}）`,
        )}>
        <Links items={filteredLanguages} weighted />
      </Section>
    </>
  );
}
