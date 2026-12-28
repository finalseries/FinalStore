import data from "../../data/catalog.json";
import type { App, AppSummary, Catalog } from "./types";

const catalog = data as Catalog;
const byId = new Map(catalog.apps.map((app) => [app.id, app]));
const summaries: AppSummary[] = catalog.apps.map((app) => ({
  id: app.id,
  owner: app.owner,
  repo: app.repo,
  name: app.name,
  tagline: app.tagline,
  icon: app.icon,
  category: app.category,
  platforms: app.platforms,
  alternativeTo: app.alternativeTo,
  stars: app.stars,
  starsWeek: app.starsWeek,
  license: app.license,
  version: app.version,
  updatedAt: app.updatedAt,
  sources: app.sources,
  addedAt: app.addedAt,
  language: app.language,
  tags: app.tags,
  files: [...new Set(app.assets.map((a) => a.platform))],
}));
const cards = new Map(summaries.map((app) => [app.id, app]));

function frequencies(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

export function getTags() {
  const counts = frequencies(summaries.flatMap((app) => app.tags));
  return catalog.tags
    .map((tag) => ({ ...tag, count: counts.get(tag.id) ?? 0 }))
    .filter((tag) => tag.count > 0)
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, "en"));
}

export function getLanguages() {
  return Array.from(
    frequencies(
      summaries.flatMap(({ language }) => (language ? [language] : [])),
    ),
    ([name, count]) => ({ name, count }),
  ).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
}

export const getCatalogDate = () => catalog.generatedAt;
export const getAllApps = () => [...catalog.apps];
export const getApp = (owner: string, repo: string) =>
  byId.get((owner + "/" + repo).toLowerCase()) ?? null;
export const getSummaries = () => [...summaries];
export const getProducts = () =>
  [...catalog.products].sort((a, b) => b.appIds.length - a.appIds.length);
export const getProduct = (slug: string) =>
  catalog.products.find((p) => p.slug === slug) ?? null;
export const getAlternatives = (slug: string) =>
  getProduct(slug)?.appIds.flatMap((id) => cards.get(id) ?? []) ?? [];

export function getRelated(app: App, limit = 6) {
  const shared = (other: AppSummary) =>
    other.alternativeTo.some((slug) => app.alternativeTo.includes(slug));
  return summaries
    .filter(
      (other) =>
        other.id !== app.id &&
        (shared(other) || other.category === app.category),
    )
    .sort((a, b) => Number(shared(b)) - Number(shared(a)) || b.stars - a.stars)
    .slice(0, limit);
}

function issue(app: AppSummary) {
  return Math.max(
    0,
    ...app.sources
      .filter((s) => s.source === "hellogithub")
      .map((s) => Number(s.label.match(/\d+/)?.[0] ?? 0)),
  );
}

export const getRecentlyRecommended = (limit = 12) =>
  summaries
    .filter(issue)
    .sort((a, b) => issue(b) - issue(a) || b.stars - a.stars)
    .slice(0, limit);
export const getRecentlyUpdated = (limit = 12) =>
  getSummaries()
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit);

export function getRising(limit = 12) {
  const measured = summaries.filter((app) => app.starsWeek !== null);
  return measured.length
    ? measured.sort((a, b) => b.starsWeek! - a.starsWeek!).slice(0, limit)
    : null;
}
