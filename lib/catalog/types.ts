/**
 * Contract between the data pipeline (scripts/, data/) and the pages (app/, components/).
 * Plain TypeScript with no framework imports, so the pipeline runs outside Next.js.
 */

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

export type SourceId = "awesome-selfhosted" | "hellogithub" | "openalternative";

/** Who recommended the app. We store the fact and a link, never the source's own text. */
export interface SourceMention {
  source: SourceId;
  /** Shown as is, e.g. "HelloGitHub 第 128 期". */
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
  /** One line in Traditional Chinese (Taiwan), written for this site. About 15 to 40 characters. */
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
}

export interface App extends AppSummary {
  /** Two to four sentences in Traditional Chinese (Taiwan), written for this site. */
  summary: string;
  /** Original GitHub description. */
  description: string;
  homepage: string | null;
  repoUrl: string;
  language: string | null;
  topics: string[];
  screenshots: string[];
  release: Release | null;
  assets: Asset[];
}

/** Paid or proprietary product that listed apps can replace. */
export interface Product {
  slug: string;
  name: string;
  /** Other spellings people search for, including Chinese ones. */
  aliases: string[];
  /** What it is, in a few Traditional Chinese words, e.g. "雲端相簿". */
  kind: string;
  /** App ids, best first. */
  appIds: string[];
}

export interface Catalog {
  generatedAt: string;
  apps: App[];
  products: Product[];
}
