import { FavoritesPage, favoritesMetadata } from "@/components/pages/favorites";

export const metadata = favoritesMetadata("zh");

export default function Page() {
  return <FavoritesPage lang="zh" />;
}
