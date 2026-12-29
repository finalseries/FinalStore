import { z } from "zod";
import { youtubeId } from "../lib/media";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type AppData,
  type CatalogData,
} from "../lib/catalog/types";
import { classifyAssets, https, releaseLink } from "./assets";
import { repoPattern, type Facts } from "./github";
import { mentions, uniqueMentions, type Sources } from "./sources";
import { tags, topicTags, readingFor, releaseHistory } from "./metadata";

const nonempty = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const licenses =
  /^(?:MIT|ISC|Apache-2\.0|BSD-[23]-Clause|(?:A|L)?GPL-[23]\.[01](?:-or-later|-only)?|MPL-2\.0|EPL-2\.0|Unlicense|Zlib|Artistic-2\.0|AGPL-3\.0|GPL-2\.0 OR GPL-3\.0|BSL-1\.0|EUPL-1\.2|OSL-3\.0)$/;

const mediaUrl = z.string().refine((value) => !!https(value), "Expected HTTPS");

function allowedMedia(value: string, home: string | null, video: boolean) {
  const link = https(value);
  if (!link) return false;
  const { hostname, pathname } = new URL(link);
  const githubFile =
    hostname === "raw.githubusercontent.com" ||
    hostname === "user-images.githubusercontent.com";
  if (!githubFile && hostname.endsWith(".githubusercontent.com")) return false;
  if (
    hostname === "github.com" &&
    /^\/user-attachments\/assets\/.+/.test(pathname)
  )
    return true;
  if (video) {
    // GitHub's older upload links have no file extension.
    if (
      hostname === "github.com" &&
      /^\/[\w-]+\/[\w.-]+\/assets\/\d+\/[\w-]+$/.test(pathname)
    )
      return true;
    return (
      youtubeId(value) !== null ||
      ((githubFile || hostname === "github.com" || hostname === home) &&
        /\.(mp4|webm|mov)$/i.test(pathname))
    );
  }
  if (hostname === "github.com")
    return /^\/[\w-]+\/[\w.-]+\/(?:raw|assets)\/.+/.test(pathname);
  if (hostname === "f-droid.org") return /^\/repo\/.+/.test(pathname);
  return (
    githubFile ||
    hostname === "dl.flathub.org" ||
    hostname.endsWith(".mzstatic.com") ||
    (!!home && (hostname === home || hostname.endsWith("." + home)))
  );
}

export const mediaSchema = z
  .object({
    homepage: mediaUrl.nullish(),
    screenshots: z
      .array(mediaUrl)
      .max(4)
      .refine(
        (urls) => new Set(urls).size === urls.length,
        "Duplicate screenshot",
      )
      .optional(),
    video: mediaUrl.optional(),
    demo: mediaUrl
      .refine((value) => {
        const url = https(value);
        return url && !/(^|\.)github\.com\.?$/.test(new URL(url).hostname);
      }, "Use a demo outside github.com")
      .optional(),
    example: z
      .object({
        command: z
          .string()
          .min(1)
          .max(200)
          .regex(/^[^\p{Cc}\p{Zl}\p{Zp}]+$/u),
        output: z
          .string()
          .max(1200)
          .refine(
            (value) =>
              value.split("\n").length <= 14 &&
              !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value.replaceAll("\n", "")),
          )
          .optional(),
      })
      .optional(),
  })
  .superRefine((app, ctx) => {
    const home = https(app.homepage ?? null);
    const host = home && new URL(home).hostname;
    app.screenshots?.forEach((url, i) => {
      if (!allowedMedia(url, host, false))
        ctx.addIssue({
          code: "custom",
          path: ["screenshots", i],
          message: "Invalid screenshot host or path",
        });
    });
    if (app.video && !allowedMedia(app.video, host, true))
      ctx.addIssue({
        code: "custom",
        path: ["video"],
        message: "Invalid video URL",
      });
  });

export const curatedSchema = z
  .array(
    mediaSchema
      .safeExtend({
        repo: z.string().regex(repoPattern),
        name: nonempty,
        nameEn: nonempty.optional(),
        category: z.enum(CATEGORY_IDS),
        platforms: z.array(z.enum(PLATFORM_IDS)).min(1),
        alternativeTo: z.array(slug),
        tagline: nonempty,
        summary: nonempty,
        taglineEn: nonempty,
        summaryEn: nonempty,
        license: z.string().regex(licenses).optional(),
        homepage: mediaUrl.optional(),
        icon: z
          .url()
          .regex(/^https:\/\/raw\.githubusercontent\.com\//)
          .nullable()
          .optional(),
        useOrgIcon: z.literal(true).optional(),
      })
      .refine((app) => app.nameEn || !/\p{Script=Han}/u.test(app.name), {
        message: "Add nameEn: the name is written in Chinese",
        path: ["nameEn"],
      }),
  )
  .min(1);
export const productsSchema = z.array(
  z.object({
    slug,
    name: nonempty,
    kind: nonempty,
    kindEn: nonempty,
    aliases: z.array(nonempty),
  }),
);
export type Curated = z.infer<typeof curatedSchema>[number];
export type History = Record<string, Record<string, number>>;
export type Aliases = Record<string, string>;

export function setMedia(app: AppData, entry: Curated) {
  app.screenshots = entry.screenshots ?? [];
  if (entry.video) app.video = entry.video;
  else delete app.video;
  if (entry.demo) app.demo = entry.demo;
  else delete app.demo;
  if (entry.example) app.example = entry.example;
  else delete app.example;
}

const unique = <T>(values: T[]) => [...new Set(values)];
const day = (date: string, days = 0) =>
  new Date(Date.parse(date) - days * 86400000).toISOString().slice(0, 10);

function makeApp(
  c: Curated,
  f: Facts,
  sources: Sources,
  addedAt: string,
  ids: string[],
  old?: AppData,
): AppData | null {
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
  const topics = f.repositoryTopics.nodes.map((n) => n.topic.name);
  const release = r
    ? {
        tag: r.tagName,
        publishedAt: r.publishedAt,
        url: r.url,
        prerelease: r.isPrerelease,
      }
    : null;
  return {
    id,
    addedAt,
    owner,
    repo,
    name: c.name,
    ...(c.nameEn && { nameEn: c.nameEn }),
    category: c.category,
    platforms: c.platforms,
    tagline: c.tagline,
    summary: c.summary,
    taglineEn: c.taglineEn,
    summaryEn: c.summaryEn,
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
    sources: mentions(sources, ids, c.name, old?.sources ?? []),
    description: f.description ?? "",
    homepage: https(c.homepage ?? f.homepageUrl),
    repoUrl: "https://github.com/" + f.nameWithOwner,
    language: f.primaryLanguage?.name ?? null,
    topics,
    tags: topicTags(topics, ids),
    reading: readingFor(ids),
    history: releaseHistory(f, id, release),
    screenshots: [],
    release,
    assets: classifyAssets(r?.releaseAssets.nodes ?? [], id).filter(
      (asset) => asset.format !== "apk" || c.platforms.includes("android"),
    ),
  };
}

export function mergeApps(a: AppData, b: AppData): AppData {
  return {
    ...a,
    addedAt: a.addedAt < b.addedAt ? a.addedAt : b.addedAt,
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
  previous?: CatalogData;
  history?: History;
  aliases?: Aliases;
  firstListed?: Record<string, string>;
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
  firstListed = {},
  now,
}: Input) {
  const old = new Map(previous?.apps.map((app) => [app.id, app]));
  const byId = new Map<string, AppData>();
  const fresh = new Set<string>();
  const archived = new Set<string>();
  const redirects: Aliases = {};
  const firstDates = { ...firstListed };
  const today = new Date(Date.parse(now) + 8 * 3600_000)
    .toISOString()
    .slice(0, 10);
  const priorNames = new Map<string, string[]>();
  for (const [key, id] of Object.entries(aliases)) {
    const names = priorNames.get(id) ?? [];
    names.push(key);
    priorNames.set(id, names);
  }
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
    const prior = old.get(id) ?? old.get(priorId);
    const ids = unique([
      id,
      key,
      priorId,
      ...(priorNames.get(priorId) ?? []),
      ...(priorNames.get(id) ?? []),
    ]);
    for (const name of ids) if (name !== id) redirects[name] = id;
    const addedAt =
      [prior?.addedAt, ...ids.map((name) => firstDates[name])]
        .filter(Boolean)
        .sort()[0] ?? today;
    let app = f && makeApp(entry, f, sources, addedAt, ids, prior);
    if (!app) {
      missing++;
      console.warn(
        "Missing facts, release link or reviewed license",
        key,
        prior ? "retained" : "omitted",
      );
      if (!prior) continue;
      app = {
        ...prior,
        starsWeek: null,
        addedAt,
        tags: topicTags(prior.topics, ids),
        reading: readingFor(ids),
        history: prior.history ?? (prior.release ? [prior.release] : []),
      };
    } else {
      for (const values of Object.values(dates)) {
        if (priorId !== id && values[priorId] !== undefined)
          values[id] ??= values[priorId];
      }
      const lastWeek = dates[day(now, 7)]?.[id];
      if (lastWeek !== undefined) app.starsWeek = app.stars - lastWeek;
      dates[day(now)][id] = app.stars;
    }
    setMedia(app, entry);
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
    firstDates[app.id] = app.addedAt;
    if (app.alternativeTo.some((s) => !known.has(s)))
      throw Error("Unknown product for " + app.id);
    const urls = [app.repoUrl, app.icon, ...app.sources.map((s) => s.url)];
    if (
      !mediaSchema.safeParse(app).success ||
      urls.some((url) => url !== null && !https(url)) ||
      !licenses.test(app.license) ||
      (app.release && !releaseLink(app.release.url, app.id, "tag")) ||
      app.assets.some((asset) => !releaseLink(asset.url, app.id, "download"))
    )
      throw Error("Invalid app " + app.id);
  }
  const catalog: CatalogData = {
    generatedAt: now,
    tags,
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
  return {
    catalog,
    history: dates,
    aliases: redirects,
    firstListed: firstDates,
  };
}
