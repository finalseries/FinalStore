import type { Metadata } from "next";

import { Favorites } from "@/components/site/favorites";
import { PageTitle } from "@/components/site/section";

export const metadata: Metadata = {
  title: "我的收藏",
  description: "你在這個瀏覽器收藏的開源軟體，可產生分享連結或匯出裝機清單。",
  robots: { index: false },
};

export default function FavoritesPage() {
  return (
    <>
      <PageTitle title="我的收藏">
        收藏預設保存在這個瀏覽器；想換電腦或推薦給朋友時，可以複製分享網址或匯出成 Markdown 裝機清單。
      </PageTitle>
      <div className="page-x py-6">
        <Favorites />
      </div>
    </>
  );
}
