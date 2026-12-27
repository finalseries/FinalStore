import type { MetadataRoute } from "next";
import { getAllApps, getProducts } from "@/lib/catalog";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/apps/",
    "/alternatives/",
    "/self-hosted/",
    "/about/",
    ...getAllApps().map((app) => "/apps/" + app.id + "/"),
    ...getProducts().map((product) => "/alternatives/" + product.slug + "/"),
  ];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
