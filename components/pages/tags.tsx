import { PageTitle } from "@/components/site/section";
import { TagsBrowser } from "@/components/site/tags-browser";
import { getLanguages, getTags } from "@/lib/catalog";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";

export function tagsMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/tags/", {
    title: t("Tags and programming languages", "標籤和程式語言"),
    description: t(
      "Browse open-source software by topic or by programming language.",
      "依主題標籤或程式語言瀏覽開源軟體。",
    ),
  });
}

export function TagsPage({ lang }: { lang: Lang }) {
  const { t } = i18n(lang);
  const tags = getTags(lang).map((tag) => ({ href: `/apps/?tag=${tag.id}`, label: tag.label, count: tag.count }));
  const languages = getLanguages().map((l) => ({
    href: `/apps/?language=${encodeURIComponent(l.name)}`,
    label: l.name,
    count: l.count,
  }));

  return (
    <>
      <PageTitle title={t("Tags and languages", "標籤和程式語言")}>
        {t(
          "Find software by topic, or by the programming language it is written in.",
          "依主題關鍵字或開發使用的程式語言找開源軟體。",
        )}
      </PageTitle>
      <TagsBrowser tags={tags} languages={languages} />
    </>
  );
}
