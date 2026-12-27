import type { Metadata } from "next";
import Link from "next/link";

import { PageTitle, Section } from "@/components/site/section";
import { getLanguages, getTags } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "標籤和程式語言",
  description: "依主題標籤或程式語言瀏覽開源軟體。",
};

function Links({ items }: { items: { href: string; label: string; count: number }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 font-semibold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
          >
            {item.label}
            <span className="text-[15px] font-medium text-muted-foreground tabular-nums">{item.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function TagsPage() {
  return (
    <>
      <PageTitle title="標籤和程式語言" />
      <Section title="標籤">
        <Links items={getTags().map((t) => ({ href: `/apps/?tag=${t.id}`, label: t.label, count: t.count }))} />
      </Section>
      <Section title="程式語言">
        <Links
          items={getLanguages().map((l) => ({
            href: `/apps/?language=${encodeURIComponent(l.name)}`,
            label: l.name,
            count: l.count,
          }))}
        />
      </Section>
    </>
  );
}
