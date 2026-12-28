import type { Metadata } from "next";

import { PageTitle } from "@/components/site/section";
import { TagsBrowser } from "@/components/site/tags-browser";
import { getLanguages, getTags } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "標籤和程式語言",
  description: "依主題標籤或程式語言瀏覽開源軟體。",
};

export default function TagsPage() {
  const tags = getTags().map((t) => ({ href: `/apps/?tag=${t.id}`, label: t.label, count: t.count }));
  const languages = getLanguages().map((l) => ({
    href: `/apps/?language=${encodeURIComponent(l.name)}`,
    label: l.name,
    count: l.count,
  }));

  return (
    <>
      <PageTitle title="標籤和程式語言">依主題關鍵字或開發使用的程式語言找開源軟體。</PageTitle>
      <TagsBrowser tags={tags} languages={languages} />
    </>
  );
}
