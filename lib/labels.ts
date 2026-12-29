import type { Arch, CategoryId, Lang, PlatformId, SourceId } from "@/lib/catalog/types";

export interface Labels {
  platform: Record<PlatformId, string>;
  category: Record<CategoryId, string>;
  source: Record<SourceId, string>;
  /** Puts names in one line, e.g. "Windows, macOS". */
  list: (names: readonly string[]) => string;
  arch: (arch: Arch, platform: PlatformId) => string;
  /** "57.8k" in English, "5.8 萬" in Chinese. */
  count: (n: number) => string;
  stars: (n: number) => string;
  date: (iso: string) => string;
}

function dateFormatter(locale: string, timeZone: string, month: "short" | "numeric") {
  const format = new Intl.DateTimeFormat(locale, { timeZone, year: "numeric", month, day: "numeric" });
  return (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : format.format(d);
  };
}

const en: Labels = {
  platform: {
    windows: "Windows",
    macos: "macOS",
    linux: "Linux",
    android: "Android",
    ios: "iOS",
    selfhosted: "Self-hosted",
    web: "Web",
  },
  category: {
    ai: "AI tools",
    productivity: "Productivity",
    notes: "Notes & documents",
    design: "Design & drawing",
    media: "Audio & video",
    download: "Downloaders",
    network: "Network & remote",
    security: "Passwords & privacy",
    files: "Files & backup",
    system: "System tools",
    developer: "Developer tools",
    communication: "Communication",
    business: "Business",
    home: "Home & daily life",
    education: "Learning",
    games: "Games",
  },
  source: {
    hellogithub: "HelloGitHub",
    ruanyifeng: "Ruan Yifeng's Weekly",
    openalternative: "OpenAlternative",
    "awesome-selfhosted": "Awesome Selfhosted",
  },
  list: (names) => names.join(", "),
  arch: (arch, platform) => {
    if (platform === "macos" && arch === "arm64") return "Apple silicon";
    if (platform === "macos" && arch === "x64") return "Intel";
    return { x64: "64-bit", arm64: "ARM64", x86: "32-bit", universal: "Universal", unknown: "" }[arch];
  },
  count: (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n)),
  stars: (n) => `${en.count(n)} ${n === 1 ? "star" : "stars"}`,
  date: dateFormatter("en-US", "UTC", "short"),
};

const zh: Labels = {
  platform: { ...en.platform, selfhosted: "自架", web: "網頁" },
  category: {
    ai: "AI 工具",
    productivity: "生產力",
    notes: "筆記與文件",
    design: "設計與繪圖",
    media: "影音",
    download: "下載工具",
    network: "網路與遠端",
    security: "密碼與隱私",
    files: "檔案與備份",
    system: "系統工具",
    developer: "開發工具",
    communication: "通訊",
    business: "商務",
    home: "居家生活",
    education: "學習",
    games: "遊戲",
  },
  source: { ...en.source, ruanyifeng: "阮一峰週刊" },
  list: (names) => names.join("、"),
  arch: (arch, platform) => {
    if (platform === "macos" && arch === "arm64") return "Apple 晶片";
    if (platform === "macos" && arch === "x64") return "Intel";
    return { x64: "64 位元", arm64: "ARM64", x86: "32 位元", universal: "通用版", unknown: "" }[arch];
  },
  count: (n) =>
    n >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, "")} 萬` : n.toLocaleString("en-US"),
  // "3.9 萬星" but "5,668 星": no space after 萬.
  stars: (n) => (n >= 10000 ? `${zh.count(n)}星` : `${zh.count(n)} 星`),
  // Taiwan time, so the build machine's zone does not matter.
  date: dateFormatter("zh-TW", "Asia/Taipei", "numeric"),
};

export const labels: Record<Lang, Labels> = { en, zh };

export function formatSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(bytes >= 1e8 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}
