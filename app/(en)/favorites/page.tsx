import { FavoritesPage, favoritesMetadata } from "@/components/pages/favorites";

export const metadata = favoritesMetadata("en");

export default function Page() {
  return <FavoritesPage lang="en" />;
}
