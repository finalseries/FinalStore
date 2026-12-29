import type { MetadataRoute } from "next";
import { getAllApps, getProducts } from "@/lib/catalog";
import { LANGS } from "@/lib/catalog/types";
import { htmlLang, localePath } from "@/lib/i18n";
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
    ...getRankings("en").map((ranking) => "/rank/" + ranking.id + "/"),
    ...getAllApps("en").map((app) => "/apps/" + app.id + "/"),
    ...getProducts("en").map((product) => "/alternatives/" + product.slug + "/"),
  ];
  return paths.flatMap((path) => {
    const languages = Object.fromEntries(LANGS.map((lang) => [htmlLang[lang], site.url + localePath(lang, path)]));
    return LANGS.map((lang) => ({ url: site.url + localePath(lang, path), alternates: { languages } }));
  });
}
