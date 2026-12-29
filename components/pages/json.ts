import { getAllApps, getProducts, getSummaries, getTags } from "@/lib/catalog";
import type { App, Lang } from "@/lib/catalog/types";
import type { SearchIndex } from "@/lib/use-index";

/** What the explore page shows on top of the search index. */
export type ExploreDetails = Record<string, Pick<App, "summary" | "screenshots" | "video" | "demo" | "example">>;

export function exploreJson(lang: Lang) {
  const details: ExploreDetails = Object.fromEntries(
    getAllApps(lang).map(({ id, summary, screenshots, video, demo, example }) => [
      id,
      { summary, screenshots, video, demo, example },
    ]),
  );
  return Response.json(details);
}

/** Loaded by search, filters and favourites when first needed, so pages do not carry the whole catalog. */
export function searchIndexJson(lang: Lang) {
  const index: SearchIndex = {
    apps: getSummaries(lang),
    products: getProducts(lang),
    tags: getTags(lang).map(({ id, label }) => ({ id, label })),
  };
  return Response.json(index);
}
