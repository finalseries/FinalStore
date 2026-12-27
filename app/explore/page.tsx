import type { Metadata } from "next";

import { Explore } from "@/components/site/explore";
import { getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS, PLATFORM_IDS } from "@/lib/catalog/types";

export const metadata: Metadata = {
  title: "探索",
  description: "一次看一個開源軟體，隨機出現，看過的不會重複。",
  alternates: { canonical: "/explore/" },
};

export default function ExplorePage() {
  const apps = getSummaries();
  return (
    <Explore
      categories={CATEGORY_IDS.filter((id) => apps.some((a) => a.category === id))}
      platforms={PLATFORM_IDS.filter((id) => apps.some((a) => a.platforms.includes(id)))}
    />
  );
}
