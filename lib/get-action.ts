import type { App, AppSummary, Asset, PlatformId } from "@/lib/catalog/types";
import { archLabel, formatSize, platformLabels } from "@/lib/labels";

export type DevicePlatform = Asset["platform"];

const DESKTOP_ORDER: readonly DevicePlatform[] = ["windows", "macos", "linux"];
const MOBILE_ORDER: readonly DevicePlatform[] = ["android", "ios"];
const NATIVE_ORDER: readonly DevicePlatform[] = ["windows", "macos", "linux", "android", "ios"];
const ARCHIVES = new Set(["zip", "7z", "gz", "xz", "zst", "bz2", "tgz", "tar.gz", "tar.xz", "tar.zst", "tar.bz2"]);
const EXOTIC_ARCH = /riscv|armeabi|armhf|armel|arm32|armv[4-7]|arm[._-]|ppc|s390|loongarch|mips|linux32/i;

const ARCH_ORDER: Record<DevicePlatform, Asset["arch"][]> = {
  windows: ["x64", "universal", "unknown", "x86", "arm64"],
  macos: ["universal", "arm64", "x64", "unknown", "x86"],
  linux: ["x64", "universal", "unknown", "arm64", "x86"],
  android: ["universal", "arm64", "unknown", "x64", "x86"],
  ios: ["universal", "arm64", "unknown", "x64", "x86"],
};

export function packageKind(format: string): string {
  const f = format.toLowerCase();
  if (ARCHIVES.has(f)) return "免安裝壓縮包";
  if (f === "appimage") return "免安裝執行檔";
  if (["exe", "msi", "dmg", "pkg", "deb", "rpm", "apk", "ipa"].includes(f)) return "安裝檔";
  return "";
}

export function describeAsset(asset: Asset, version?: string | null): string {
  return [
    version ?? null,
    packageKind(asset.format),
    archLabel(asset.arch, asset.platform),
    `.${asset.format}`,
    formatSize(asset.size),
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * True when an ordinary person can install or open the app directly,
 * without first provisioning a server or Docker container.
 * Self-hosted services with only mobile companion apps (e.g. Immich, Linkwarden, DocuSeal) require a server first.
 */
export function isReadyToUse(app: Pick<AppSummary, "platforms">): boolean {
  const hasDesktop = DESKTOP_ORDER.some((p) => app.platforms.includes(p));
  if (app.platforms.includes("selfhosted")) return hasDesktop;
  if (hasDesktop || MOBILE_ORDER.some((p) => app.platforms.includes(p))) return true;
  return app.platforms.includes("web");
}

/** Short human label describing how a visitor gets the app. */
export function acquisitionLabel(app: Pick<AppSummary, "platforms" | "files">): string {
  if (!isReadyToUse(app)) {
    return MOBILE_ORDER.some((p) => app.platforms.includes(p)) ? "需自架主機（有手機 App）" : "需自架主機";
  }
  const nativeFiles = (app.files ?? []).filter((p) => app.platforms.includes(p));
  if (nativeFiles.length > 0) return "直接下載安裝";
  if (NATIVE_ORDER.some((p) => app.platforms.includes(p))) return "官網／商店取得";
  return "開啟網頁即用";
}

/** Whether the app works directly on the visitor's device without setting up a server. */
export function worksOnDevice(app: Pick<AppSummary, "platforms">, device: DevicePlatform | null): boolean {
  if (!device || !isReadyToUse(app)) return false;
  if (app.platforms.includes(device)) return true;
  return app.platforms.includes("web") && !app.platforms.includes("selfhosted");
}

/**
 * Picks up to two primary installer files for a given native platform.
 * Avoids serving an ARM64-only installer to standard x64 Windows/Linux machines when an unlabeled build exists.
 */
export function choosePlatformAssets(assets: readonly Asset[], platform: DevicePlatform): Asset[] {
  const files = assets.filter((a) => a.platform === platform);
  if (files.length === 0) return [];
  const rank = (a: Asset) => (ARCHIVES.has(a.format) ? 10 : 0) + ARCH_ORDER[platform].indexOf(a.arch);
  const recommended = files.filter((a) => a.recommended).sort((a, b) => rank(a) - rank(b));
  const unlabeled = files.filter((a) => a.arch === "unknown" && !EXOTIC_ARCH.test(a.name));

  // Upstream classifyAssets skips unlabeled files whenever an explicit arch (even arm64-only) exists.
  // On Windows and Linux, prefer the main unlabeled installer over an ARM64-only file for mainstream x64 PCs.
  if ((platform === "windows" || platform === "linux") && recommended[0]?.arch === "arm64" && unlabeled.length > 0) {
    return [unlabeled[0]];
  }

  const [first, second] = recommended.length > 0 ? recommended : unlabeled.length > 0 ? unlabeled : files;
  if (!first) return [];

  if (platform === "macos" && first.arch === "arm64") {
    if (second?.arch === "x64") return [first, second];
    if (!second && unlabeled.length > 0) return [first, unlabeled[0]];
  }
  return [first];
}

export type GetAction =
  | {
      kind: "download";
      platform: DevicePlatform;
      files: Asset[];
      label: string;
      note: string;
    }
  | {
      kind: "choose-platform";
      label: string;
      note: string;
    }
  | {
      kind: "external";
      url: string;
      label: string;
      note: string;
    }
  | {
      kind: "unsupported";
      device: DevicePlatform;
      supportedText: string;
      fallbackUrl: string;
      hasHomepage: boolean;
    };

/**
 * Resolves the single primary call-to-action on an app page without contradictions.
 */
export function resolveGetAction(
  app: Pick<App, "platforms" | "assets" | "homepage" | "repoUrl" | "version">,
  device: DevicePlatform | null,
): GetAction {
  const hasHomepage = Boolean(app.homepage);
  const officialUrl = app.homepage ?? app.repoUrl;
  const officialPlace = hasHomepage ? "官網" : "GitHub 專案頁";
  const clientAssets = app.assets.filter((a) => app.platforms.includes(a.platform));

  // 1. Server-first apps (including self-hosted services with companion mobile apps like Immich)
  if (!isReadyToUse(app)) {
    const hasMobileCompanion = MOBILE_ORDER.some((p) => app.platforms.includes(p));
    return {
      kind: "external",
      url: officialUrl,
      label: "看架設與安裝說明",
      note: hasMobileCompanion
        ? "需先架設在主機或 NAS（另有手機 App 可連線）"
        : "需自行架設在主機或 NAS（多半使用 Docker）",
    };
  }

  // 2. Known visitor OS
  if (device) {
    if (app.platforms.includes(device)) {
      const files = choosePlatformAssets(clientAssets, device);
      if (files.length > 0) {
        const armOnly = (device === "windows" || device === "linux") && files.length === 1 && files[0].arch === "arm64";
        return {
          kind: "download",
          platform: device,
          files,
          label: armOnly ? `下載 ${platformLabels[device]} 版（ARM64）` : `下載 ${platformLabels[device]} 版`,
          note: describeAsset(files[0], app.version),
        };
      }
      return {
        kind: "external",
        url: officialUrl,
        label: `前往${officialPlace}取得 ${platformLabels[device]} 版`,
        note:
          device === "ios" || device === "android"
            ? `透過${officialPlace}或應用程式商店安裝`
            : `安裝檔發布於${officialPlace}`,
      };
    }

    if (app.platforms.includes("web") && !app.platforms.includes("selfhosted")) {
      return {
        kind: "external",
        url: officialUrl,
        label: hasHomepage ? "開啟網頁版" : "前往 GitHub 專案頁取得",
        note: hasHomepage ? "免安裝，直接在瀏覽器使用" : "支援瀏覽器或擴充套件",
      };
    }

    const supported = app.platforms.map((p: PlatformId) => platformLabels[p]).join("、");
    return {
      kind: "unsupported",
      device,
      supportedText: `沒有 ${platformLabels[device]} 版，支援 ${supported}`,
      fallbackUrl: officialUrl,
      hasHomepage,
    };
  }

  // 3. Neutral SSR / unknown-OS state: never hardcode a foreign OS binary into static HTML
  const assetPlatforms = NATIVE_ORDER.filter((p) => clientAssets.some((a) => a.platform === p));
  if (assetPlatforms.length > 0) {
    return {
      kind: "choose-platform",
      label: "選擇系統下載",
      note: [app.version, assetPlatforms.map((p) => platformLabels[p]).join("、")].filter(Boolean).join(" · "),
    };
  }

  if (app.platforms.includes("web") && !NATIVE_ORDER.some((p) => app.platforms.includes(p))) {
    return {
      kind: "external",
      url: officialUrl,
      label: hasHomepage ? "開啟網頁版" : "前往 GitHub 專案頁取得",
      note: hasHomepage ? "免安裝，直接在瀏覽器使用" : "支援瀏覽器或擴充套件",
    };
  }

  return {
    kind: "external",
    url: officialUrl,
    label: hasHomepage ? "前往官方網站下載" : "前往 GitHub 專案頁",
    note: `支援 ${app.platforms.map((p) => platformLabels[p]).join("、")}`,
  };
}
