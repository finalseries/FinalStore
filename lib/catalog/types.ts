/**
 * Contract between the data pipeline (scripts/, data/) and the pages (app/, components/).
 * Plain TypeScript with no framework imports, so the pipeline runs outside Next.js.
 */

export const LANGS = ["en", "zh"] as const;
export type Lang = (typeof LANGS)[number];

export const PLATFORM_IDS = ["windows", "macos", "linux", "android", "ios", "selfhosted", "web"] as const;
export type PlatformId = (typeof PLATFORM_IDS)[number];

export const CATEGORY_IDS = [
  "ai",
  "productivity",
  "notes",
  "design",
  "media",
  "download",
  "network",
  "security",
  "files",
  "system",
  "developer",
  "communication",
  "business",
  "home",
  "education",
  "games",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export type Arch = "x64" | "arm64" | "x86" | "universal" | "unknown";

export interface Asset {
  name: string;
  /** Always the original https://github.com/... release URL, never a proxy. */
  url: string;
  size: number;
  platform: Exclude<PlatformId, "web" | "selfhosted">;
  arch: Arch;
  /** Lower-case extension without the dot: exe, msi, dmg, appimage, deb, apk, zip... */
  format: string;
  /** Lower-case hex, only when GitHub reports a digest. */
  sha256?: string;
  downloads: number;
  /** The one file to offer first for this platform. At most one per platform and arch. */
  recommended: boolean;
}

export interface Release {
  tag: string;
  publishedAt: string;
  url: string;
  prerelease: boolean;
}

export type SourceId = "awesome-selfhosted" | "hellogithub" | "openalternative" | "ruanyifeng";

/** Who recommended the app. We store the fact and a link, never the source's own text. */
export interface SourceMention {
  source: SourceId;
  /** Periodicals include the issue number in either language. */
  label: string;
  url: string;
}

/** Light record used by lists, cards and client-side search. */
export interface AppSummary {
  /** Lower-case "owner/repo". Unique. */
  id: string;
  owner: string;
  repo: string;
  /** Display name, e.g. "Immich". */
  name: string;
  /** One line about what the app does. */
  tagline: string;
  icon: string | null;
  category: CategoryId;
  platforms: PlatformId[];
  /** Slugs into Product, e.g. ["google-photos"]. */
  alternativeTo: string[];
  stars: number;
  /** Stars gained in the last 7 days. null until there is a week of history. Never estimated. */
  starsWeek: number | null;
  license: string;
  version: string | null;
  /** Date of the latest release, or of the last push when there is none. */
  updatedAt: string;
  sources: SourceMention[];
  /** Day the app was first listed here, as YYYY-MM-DD. Never changes afterwards. */
  addedAt: string;
  /** Main programming language on GitHub. */
  language: string | null;
  /** Ids into Catalog.tags, at most six. */
  tags: string[];
  /** Platforms that have direct GitHub Release files. */
  files?: Asset["platform"][];
}

export interface App extends AppSummary {
  /** A short description written for this site. */
  summary: string;
  /** Original GitHub description. */
  description: string;
  homepage: string | null;
  repoUrl: string;
  topics: string[];
  /** Pictures of the real app, published by its authors. At most four. */
  screenshots: string[];
  /** One official video: a file the browser can play, or https://www.youtube.com/watch?v=ID. */
  video?: string;
  /** Official public demo that opens without installing anything. */
  demo?: string;
  /** For command-line tools: a command and, if shown, its output, copied from the project. */
  example?: { command: string; output?: string };
  release: Release | null;
  /** Up to ten published releases, newest first, including the latest one. */
  history: Release[];
  /** Longer articles about the app elsewhere, such as a hiwiki guide. Usually empty. */
  reading: { label: string; url: string }[];
  assets: Asset[];
}

/** Paid or proprietary product that listed apps can replace. */
export interface Product {
  slug: string;
  name: string;
  /** Other spellings people search for. */
  aliases: string[];
  /** What it is, in a few words, e.g. "cloud photo library". */
  kind: string;
  /** App ids, best first. */
  appIds: string[];
}

/** A tag people can browse by. GitHub topics that mean the same thing share one tag. */
export interface Tag {
  /** Lower-case, safe in a URL, e.g. "markdown". */
  id: string;
  /** Display name, e.g. "Terminals" or "Markdown". */
  label: string;
}

export interface Catalog {
  generatedAt: string;
  tags: Tag[];
  apps: App[];
  products: Product[];
}

/** Stored records keep Traditional Chinese in the original fields. */
export interface AppData extends App {
  /** Only when the name itself is written in Chinese. */
  nameEn?: string;
  taglineEn: string;
  summaryEn: string;
}

export interface ProductData extends Product {
  kindEn: string;
}

export interface TagData extends Tag {
  labelEn: string;
}

export interface CatalogData {
  generatedAt: string;
  tags: TagData[];
  apps: AppData[];
  products: ProductData[];
}
