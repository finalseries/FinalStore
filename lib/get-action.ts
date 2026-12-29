import type { App, AppSummary, Asset, Lang } from "@/lib/catalog/types";
import { i18n } from "@/lib/i18n";
import { formatSize } from "@/lib/labels";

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

export function packageKind(lang: Lang, format: string): string {
  const { t } = i18n(lang);
  const f = format.toLowerCase();
  if (ARCHIVES.has(f)) return t("Archive, no install", "免安裝壓縮包");
  if (f === "appimage") return t("Runs without installing", "免安裝執行檔");
  if (["exe", "msi", "dmg", "pkg", "deb", "rpm", "apk", "ipa"].includes(f)) return t("Installer", "安裝檔");
  return "";
}

export function describeAsset(lang: Lang, asset: Asset, version?: string | null): string {
  return [
    version ?? null,
    packageKind(lang, asset.format),
    i18n(lang).L.arch(asset.arch, asset.platform),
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
export function acquisitionLabel(lang: Lang, app: Pick<AppSummary, "platforms" | "files">): string {
  const { t } = i18n(lang);
  if (!isReadyToUse(app)) {
    return MOBILE_ORDER.some((p) => app.platforms.includes(p)) 
      ? t("Needs your own server (has a phone app)", "需自架主機（有手機 App）")
      : t("Needs your own server", "需自架主機");
  }
  const nativeFiles = (app.files ?? []).filter((p) => app.platforms.includes(p));
  if (nativeFiles.length > 0) return t("Direct download", "直接下載安裝");
  if (NATIVE_ORDER.some((p) => app.platforms.includes(p))) return t("From its website or an app store", "官網／商店取得");
  return t("Opens in the browser", "開啟網頁即用");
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
  lang: Lang,
  app: Pick<App, "platforms" | "assets" | "homepage" | "repoUrl" | "version">,
  device: DevicePlatform | null,
): GetAction {
  const { t, L } = i18n(lang);
  const hasHomepage = Boolean(app.homepage);
  const officialUrl = app.homepage ?? app.repoUrl;
  const officialPlace = hasHomepage ? t("its website", "官網") : t("GitHub", "GitHub 專案頁");
  const clientAssets = app.assets.filter((a) => app.platforms.includes(a.platform));

  // 1. Server-first apps (including self-hosted services with companion mobile apps like Immich)
  if (!isReadyToUse(app)) {
    const hasMobileCompanion = MOBILE_ORDER.some((p) => app.platforms.includes(p));
    return {
      kind: "external",
      url: officialUrl,
      label: t("Read the setup guide", "看架設與安裝說明"),
      note: hasMobileCompanion
        ? t("Set it up on a server or NAS first, then connect with its phone app", "需先架設在主機或 NAS（另有手機 App 可連線）")
        : t("Runs on your own server or NAS, usually with Docker", "需自行架設在主機或 NAS（多半使用 Docker）"),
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
          label: armOnly
            ? t(`Download for ${L.platform[device]} (ARM64)`, `下載 ${L.platform[device]} 版（ARM64）`)
            : t(`Download for ${L.platform[device]}`, `下載 ${L.platform[device]} 版`),
          note: describeAsset(lang, files[0], app.version),
        };
      }
      return {
        kind: "external",
        url: officialUrl,
        label: t(
          `Get the ${L.platform[device]} version from ${officialPlace}`,
          `前往${officialPlace}取得 ${L.platform[device]} 版`,
        ),
        note:
          device === "ios" || device === "android"
            ? t(`Install it from ${officialPlace} or an app store`, `透過${officialPlace}或應用程式商店安裝`)
            : t(`The installer is on ${officialPlace}`, `安裝檔發布於${officialPlace}`),
      };
    }

    if (app.platforms.includes("web") && !app.platforms.includes("selfhosted")) {
      return {
        kind: "external",
        url: officialUrl,
        label: hasHomepage ? t("Open the web app", "開啟網頁版") : t("Get it on GitHub", "前往 GitHub 專案頁取得"),
        note: hasHomepage
          ? t("Runs in your browser, nothing to install", "免安裝，直接在瀏覽器使用")
          : t("Runs in the browser or as an extension", "支援瀏覽器或擴充套件"),
      };
    }

    const supported = L.list(app.platforms.map((p) => L.platform[p]));
    return {
      kind: "unsupported",
      device,
      supportedText: t(
        `Not available for ${L.platform[device]}. Works on ${supported}.`,
        `沒有 ${L.platform[device]} 版，支援 ${supported}`,
      ),
      fallbackUrl: officialUrl,
      hasHomepage,
    };
  }

  // 3. Neutral SSR / unknown-OS state: never hardcode a foreign OS binary into static HTML
  const assetPlatforms = NATIVE_ORDER.filter((p) => clientAssets.some((a) => a.platform === p));
  if (assetPlatforms.length > 0) {
    return {
      kind: "choose-platform",
      label: t("Choose your system", "選擇系統下載"),
      note: [app.version, L.list(assetPlatforms.map((p) => L.platform[p]))].filter(Boolean).join(" · "),
    };
  }

  if (app.platforms.includes("web") && !NATIVE_ORDER.some((p) => app.platforms.includes(p))) {
    return {
      kind: "external",
      url: officialUrl,
      label: hasHomepage ? t("Open the web app", "開啟網頁版") : t("Get it on GitHub", "前往 GitHub 專案頁取得"),
      note: hasHomepage
          ? t("Runs in your browser, nothing to install", "免安裝，直接在瀏覽器使用")
          : t("Runs in the browser or as an extension", "支援瀏覽器或擴充套件"),
    };
  }

  return {
    kind: "external",
    url: officialUrl,
    label: hasHomepage ? t("Get it from its website", "前往官方網站下載") : t("Get it on GitHub", "前往 GitHub 專案頁"),
    note: t(
      `Works on ${L.list(app.platforms.map((p) => L.platform[p]))}`,
      `支援 ${L.list(app.platforms.map((p) => L.platform[p]))}`,
    ),
  };
}
