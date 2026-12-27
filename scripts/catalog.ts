import { z } from "zod";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type App,
  type Catalog,
} from "../lib/catalog/types";
import { classifyAssets, https, releaseLink } from "./assets";
import { repoPattern, type Facts } from "./github";
import { mentions, uniqueMentions, type Sources } from "./sources";

const nonempty = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const licenses =
  /^(?:MIT|ISC|Apache-2\.0|BSD-[23]-Clause|(?:A|L)?GPL-[23]\.[01](?:-or-later|-only)?|MPL-2\.0|EPL-2\.0|Unlicense|Zlib|Artistic-2\.0|AGPL-3\.0|GPL-2\.0 OR GPL-3\.0|BSL-1\.0|EUPL-1\.2|OSL-3\.0)$/;
export const curatedSchema = z
  .array(
    z.object({
      repo: z.string().regex(repoPattern),
      name: nonempty,
      category: z.enum(CATEGORY_IDS),
      platforms: z.array(z.enum(PLATFORM_IDS)).min(1),
      alternativeTo: z.array(slug),
      tagline: nonempty,
      summary: nonempty,
      license: z.string().regex(licenses).optional(),
      homepage: z
        .url()
        .regex(/^https:\/\//)
        .optional(),
      icon: z
        .url()
        .regex(/^https:\/\/raw\.githubusercontent\.com\//)
        .nullable()
        .optional(),
      useOrgIcon: z.literal(true).optional(),
      screenshots: z
        .array(
          z
            .url()
            .regex(
              /^https:\/\/(?:(?:raw|user-images)\.githubusercontent\.com\/|github\.com\/user-attachments\/assets\/)/,
            ),
        )
        .max(4)
        .optional(),
    }),
  )
  .min(1);
export const productsSchema = z.array(
  z.object({
    slug,
    name: nonempty,
    kind: nonempty,
    aliases: z.array(nonempty),
  }),
);
export type Curated = z.infer<typeof curatedSchema>[number];
export type History = Record<string, Record<string, number>>;
export type Aliases = Record<string, string>;

const unique = <T>(values: T[]) => [...new Set(values)];
const day = (date: string, days = 0) =>
  new Date(Date.parse(date) - days * 86400000).toISOString().slice(0, 10);

function makeApp(
  c: Curated,
  f: Facts,
  sources: Sources,
  old?: App,
): App | null {
  const id = f.nameWithOwner.toLowerCase();
  const [owner, repo] = f.nameWithOwner.split("/");
  const r = f.latestRelease;
  const license =
    f.licenseInfo?.spdxId === "NOASSERTION" || !f.licenseInfo?.spdxId
      ? c.license
      : f.licenseInfo.spdxId;
  if (
    !license ||
    !licenses.test(license) ||
    (r && !releaseLink(r.url, id, "tag"))
  )
    return null;
  return {
    id,
    owner,
    repo,
    name: c.name,
    category: c.category,
    platforms: c.platforms,
    tagline: c.tagline,
    summary: c.summary,
    alternativeTo: c.alternativeTo,
    icon:
      c.icon ??
      (c.useOrgIcon && f.owner.__typename === "Organization"
        ? https(f.owner.avatarUrl)
        : null),
    stars: f.stargazerCount,
    starsWeek: null,
    license,
    version: r?.tagName ?? null,
    updatedAt: r?.publishedAt ?? f.pushedAt,
    sources: mentions(
      sources,
      [id, c.repo.toLowerCase()],
      c.name,
      old?.sources ?? [],
    ),
    description: f.description ?? "",
    homepage: https(c.homepage ?? f.homepageUrl),
    repoUrl: "https://github.com/" + f.nameWithOwner,
    language: f.primaryLanguage?.name ?? null,
    topics: f.repositoryTopics.nodes.map((n) => n.topic.name),
    screenshots: c.screenshots ?? [],
    release: r
      ? {
          tag: r.tagName,
          publishedAt: r.publishedAt,
          url: r.url,
          prerelease: r.isPrerelease,
        }
      : null,
    assets: classifyAssets(r?.releaseAssets.nodes ?? [], id).filter(
      (asset) => asset.format !== "apk" || c.platforms.includes("android"),
    ),
  };
}

export function mergeApps(a: App, b: App): App {
  return {
    ...a,
    platforms: unique([...a.platforms, ...b.platforms]),
    alternativeTo: unique([...a.alternativeTo, ...b.alternativeTo]),
    sources: uniqueMentions([...a.sources, ...b.sources]),
  };
}

interface Input {
  curated: Curated[];
  products: z.infer<typeof productsSchema>;
  facts: Map<string, Facts>;
  sources: Sources;
  previous?: Catalog;
  history?: History;
  aliases?: Aliases;
  now: string;
}

export function buildCatalog({
  curated,
  products,
  facts,
  sources,
  previous,
  history = {},
  aliases = {},
  now,
}: Input) {
  const old = new Map(previous?.apps.map((app) => [app.id, app]));
  const byId = new Map<string, App>();
  const fresh = new Set<string>();
  const archived = new Set<string>();
  const redirects: Aliases = {};
  const dates: History = Object.fromEntries(
    Object.entries(history)
      .filter(([d]) => d >= day(now, 29) && d <= day(now))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, snapshot]) => [d, { ...snapshot }]),
  );
  dates[day(now)] = {};
  let missing = 0;
  for (const entry of curated) {
    const key = entry.repo.toLowerCase();
    const priorId = aliases[key] ?? key;
    const f = facts.get(key);
    const id = f?.nameWithOwner.toLowerCase() ?? priorId;
    if (f?.isArchived) {
      console.warn("Archived, removed", id);
      archived.add(id);
      continue;
    }
    if (id !== key) redirects[key] = id;
    const prior = old.get(id) ?? old.get(priorId);
    let app = f && makeApp(entry, f, sources, prior);
    if (!app) {
      missing++;
      console.warn(
        "Missing facts, release link or reviewed license",
        key,
        prior ? "retained" : "omitted",
      );
      if (!prior) continue;
      app = { ...prior, starsWeek: null };
    } else {
      for (const values of Object.values(dates)) {
        if (priorId !== id && values[priorId] !== undefined)
          values[id] ??= values[priorId];
      }
      const lastWeek = dates[day(now, 7)]?.[id];
      if (lastWeek !== undefined) app.starsWeek = app.stars - lastWeek;
      dates[day(now)][id] = app.stars;
    }
    const other = byId.get(app.id);
    byId.set(
      app.id,
      !other
        ? app
        : fresh.has(app.id)
          ? mergeApps(other, app)
          : mergeApps(app, other),
    );
    if (f && dates[day(now)][id] !== undefined) fresh.add(id);
  }
  if (missing * 10 > curated.length)
    throw Error("Missing over 10% of apps: " + missing + "/" + curated.length);
  for (const id of archived) byId.delete(id);
  const apps = [...byId.values()].sort((a, b) =>
    a.id.localeCompare(b.id, "en"),
  );
  const known = new Set(products.map((p) => p.slug));
  if (!apps.length || known.size !== products.length)
    throw Error("Empty catalog or duplicate product");
  for (const app of apps) {
    if (app.alternativeTo.some((s) => !known.has(s)))
      throw Error("Unknown product for " + app.id);
    const urls = [
      app.repoUrl,
      app.icon,
      app.homepage,
      ...app.screenshots,
      ...app.sources.map((s) => s.url),
    ];
    if (
      urls.some((url) => url !== null && !https(url)) ||
      !licenses.test(app.license) ||
      (app.release && !releaseLink(app.release.url, app.id, "tag")) ||
      app.assets.some((asset) => !releaseLink(asset.url, app.id, "download"))
    )
      throw Error("Invalid app " + app.id);
  }
  const catalog: Catalog = {
    generatedAt: now,
    apps,
    products: products
      .map((product) => ({
        ...product,
        appIds: apps
          .filter((app) => app.alternativeTo.includes(product.slug))
          .sort((a, b) => b.stars - a.stars)
          .map((app) => app.id),
      }))
      .filter((p) => p.appIds.length)
      .sort((a, b) => a.slug.localeCompare(b.slug, "en")),
  };
  return { catalog, history: dates, aliases: redirects };
}
