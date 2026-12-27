import type { MetadataRoute } from "next";
import { getAllApps, getProducts } from "@/lib/catalog";
import { getRankings } from "@/lib/rank";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/apps/",
    "/alternatives/",
    "/explore/",
    "/self-hosted/",
    "/tags/",
    "/submit/",
    "/about/",
    ...getRankings().map((ranking) => "/rank/" + ranking.id + "/"),
    ...getAllApps().map((app) => "/apps/" + app.id + "/"),
    ...getProducts().map((product) => "/alternatives/" + product.slug + "/"),
  ];
  return paths.map((path) => ({ url: site.url + path }));
}
