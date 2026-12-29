import data from "../../data/catalog.json";
import type { App, AppSummary, CatalogData, Lang, SourceMention } from "./types";

const catalog = data as CatalogData;
const han = /\p{Script=Han}/u;
const issues = {
  en: {
    hellogithub: "HelloGitHub issue ",
    ruanyifeng: "Ruan Yifeng's Weekly issue ",
  },
  zh: {
    hellogithub: "HelloGitHub 第 ",
    ruanyifeng: "阮一峰週刊第 ",
  },
};

function localizeSource(lang: Lang, mention: SourceMention): SourceMention {
  const { source, label } = mention;
  if (source !== "hellogithub" && source !== "ruanyifeng") return mention;
  const number = label.match(/\d+/)?.[0];
  if (!number) throw Error("Missing issue number in " + label);
  const title = issues[lang][source] + number + (lang === "zh" ? " 期" : "");
  return { ...mention, label: title };
}

function summarize(app: App): AppSummary {
  return {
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
  };
}

function frequencies(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function localize(lang: Lang) {
  const english = lang === "en";
  const apps: App[] = catalog.apps.map(({ nameEn, taglineEn, summaryEn, ...app }) => ({
    ...app,
    name: (english && nameEn) || app.name,
    tagline: english ? taglineEn : app.tagline,
    summary: english ? summaryEn : app.summary,
    description: english && han.test(app.description) ? "" : app.description,
    sources: app.sources.map((mention) => localizeSource(lang, mention)),
    reading: english ? [] : app.reading,
  }));
  const products = catalog.products
    .map(({ kindEn, ...product }) => ({
      ...product,
      kind: english ? kindEn : product.kind,
      aliases: english
        ? product.aliases.filter((alias) => !han.test(alias))
        : product.aliases,
    }))
    .sort((a, b) => b.appIds.length - a.appIds.length);
  const counts = frequencies(apps.flatMap((app) => app.tags));
  const tags = catalog.tags
    .map(({ id, label, labelEn }) => ({
      id,
      label: english ? labelEn : label,
      count: counts.get(id) ?? 0,
    }))
    .filter((tag) => tag.count > 0)
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, "en"));
  const summaries = apps.map(summarize);
  return {
    apps,
    products,
    tags,
    summaries,
    byId: new Map(apps.map((app) => [app.id, app])),
    cards: new Map(summaries.map((app) => [app.id, app])),
  };
}

const views = { en: localize("en"), zh: localize("zh") };

export const getTags = (lang: Lang) => [...views[lang].tags];
export function getLanguages() {
  return Array.from(
    frequencies(
      catalog.apps.flatMap(({ language }) => (language ? [language] : [])),
    ),
    ([name, count]) => ({ name, count }),
  ).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
}

export const getCatalogDate = () => catalog.generatedAt;
export const getAllApps = (lang: Lang) => [...views[lang].apps];
export const getApp = (lang: Lang, owner: string, repo: string) =>
  views[lang].byId.get((owner + "/" + repo).toLowerCase()) ?? null;
export const getSummaries = (lang: Lang) => [...views[lang].summaries];
export const getProducts = (lang: Lang) => [...views[lang].products];
export const getProduct = (lang: Lang, slug: string) =>
  views[lang].products.find((p) => p.slug === slug) ?? null;
export function getAlternatives(lang: Lang, slug: string) {
  const { cards } = views[lang];
  return getProduct(lang, slug)?.appIds.flatMap((id) => cards.get(id) ?? []) ?? [];
}

export function getRelated(lang: Lang, app: App, limit = 6) {
  const shared = (other: AppSummary) =>
    other.alternativeTo.some((slug) => app.alternativeTo.includes(slug));
  return views[lang].summaries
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

export const getRecentlyRecommended = (lang: Lang, limit = 12) =>
  views[lang].summaries
    .filter(issue)
    .sort((a, b) => issue(b) - issue(a) || b.stars - a.stars)
    .slice(0, limit);
export const getRecentlyUpdated = (lang: Lang, limit = 12) =>
  getSummaries(lang)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit);

export function getRising(lang: Lang, limit = 12) {
  const measured = views[lang].summaries.filter((app) => app.starsWeek !== null);
  return measured.length
    ? measured.sort((a, b) => b.starsWeek! - a.starsWeek!).slice(0, limit)
    : null;
}
