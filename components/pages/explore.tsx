import { Explore } from "@/components/site/explore";
import { getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS, PLATFORM_IDS, type Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";

export function exploreMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/explore/", {
    title: t("Explore", "探索"),
    description: t(
      "See open-source software one app at a time, in random order, without repeats.",
      "一次看一個開源軟體，隨機出現，看過的不會重複。",
    ),
  });
}

export function ExplorePage({ lang }: { lang: Lang }) {
  const apps = getSummaries(lang);
  return (
    <Explore
      categories={CATEGORY_IDS.filter((id) => apps.some((a) => a.category === id))}
      platforms={PLATFORM_IDS.filter((id) => apps.some((a) => a.platforms.includes(id)))}
    />
  );
}
