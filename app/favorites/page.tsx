import type { Metadata } from "next";

import { Favorites } from "@/components/site/favorites";
import { PageTitle } from "@/components/site/section";

export const metadata: Metadata = {
  title: "我的收藏",
  description: "你在這個瀏覽器收藏的開源軟體。",
  robots: { index: false },
};

export default function FavoritesPage() {
  return (
    <>
      <PageTitle title="我的收藏">收藏只存在這個瀏覽器，清除瀏覽資料或換裝置就看不到。</PageTitle>
      <div className="page-x py-6">
        <Favorites />
      </div>
    </>
  );
}
