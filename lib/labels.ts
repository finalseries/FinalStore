import type { Arch, CategoryId, PlatformId, SourceId } from "@/lib/catalog/types";

export const platformLabels: Record<PlatformId, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  selfhosted: "自架",
  web: "網頁",
};

export const categoryLabels: Record<CategoryId, string> = {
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
};

export const sourceLabels: Record<SourceId, string> = {
  hellogithub: "HelloGitHub",
  ruanyifeng: "阮一峰週刊",
  openalternative: "OpenAlternative",
  "awesome-selfhosted": "Awesome Selfhosted",
};

export function archLabel(arch: Arch, platform: PlatformId): string {
  if (platform === "macos") {
    if (arch === "arm64") return "Apple 晶片";
    if (arch === "x64") return "Intel";
  }
  return {
    x64: "64 位元",
    arm64: "ARM64",
    x86: "32 位元",
    universal: "通用版",
    unknown: "",
  }[arch];
}

export function formatStars(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, "")} 萬`;
  return n.toLocaleString("en-US");
}

/** "3.9 萬星" but "5,668 星": no space after 萬. */
export function starsText(n: number): string {
  const s = formatStars(n);
  return s.endsWith("萬") ? `${s}星` : `${s} 星`;
}

export function formatSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(bytes >= 1e8 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

/** Dates are shown in Taiwan time, so the build machine's zone does not matter. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(d);
}
