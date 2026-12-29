import { Favorites } from "@/components/site/favorites";
import { PageTitle } from "@/components/site/section";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";

export function favoritesMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/favorites/", {
    title: t("Favorites", "我的收藏"),
    description: t(
      "Open-source apps you saved in this browser. Share them with a link or export them as a list.",
      "你在這個瀏覽器收藏的開源軟體，可產生分享連結或匯出裝機清單。",
    ),
    robots: { index: false },
  });
}

export function FavoritesPage({ lang }: { lang: Lang }) {
  const { t } = i18n(lang);
  return (
    <>
      <PageTitle title={t("Favorites", "我的收藏")}>
        {t(
          "Favorites are saved in this browser. To move them to another device or send them to a friend, copy the share link or export a Markdown list.",
          "收藏預設保存在這個瀏覽器；想換電腦或推薦給朋友時，可以複製分享網址或匯出成 Markdown 裝機清單。",
        )}
      </PageTitle>
      <div className="page-x py-6">
        <Favorites />
      </div>
    </>
  );
}
