import type { Arch, Asset } from "../lib/catalog/types";
import type { FileInfo } from "./github";

export function https(value: string | null) {
  if (!value || !/^https:\/\//i.test(value)) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}

export function releaseLink(
  value: string,
  id: string,
  kind: "tag" | "download",
) {
  const url = https(value);
  if (!url) return null;
  const { origin, pathname } = new URL(url);
  return origin === "https://github.com" &&
    pathname.toLowerCase().startsWith("/" + id + "/releases/" + kind + "/")
    ? url
    : null;
}

const formats: Record<string, Asset["platform"]> = {
  exe: "windows",
  msi: "windows",
  msix: "windows",
  msixbundle: "windows",
  appx: "windows",
  dmg: "macos",
  pkg: "macos",
  appimage: "linux",
  deb: "linux",
  rpm: "linux",
  flatpak: "linux",
  apk: "android",
  ipa: "ios",
};

function inferPlatform(name: string): Asset["platform"] | undefined {
  if (/(^|[._-])(mac(os|osx)?|osx|darwin|apple)([._-]|$)/.test(name))
    return "macos";
  if (/(^|[._-])(windows?|win(32|64)?|winnt|w64|mingw\d*)([._-]|$)/.test(name))
    return "windows";
  if (/(^|[._-])(linux(32|64)?|ubuntu|debian|fedora)([._-]|$)/.test(name))
    return "linux";
}

function arch(name: string): Arch {
  if (/universal|all-arch|noarch|fatbinary|_all[._]/.test(name))
    return "universal";
  if (/aarch64|arm[-_]?64|armv8/.test(name)) return "arm64";
  if (/x86[_-]64|amd64|x64|win64|intel|x8664/.test(name)) return "x64";
  if (/(^|[._-])(x86|i?[3-6]86|ia32|32bit)([._-]|$)/.test(name)) return "x86";
  return "unknown";
}

export function classifyAsset(file: FileInfo, id: string): Asset | null {
  const url = releaseLink(file.downloadUrl, id, "download");
  const name = file.name.toLowerCase();
  if (
    !url ||
    !file.size ||
    /dont-use|libmpv|\.blockmap|\.zsync|sha\d+|checksum|dsym|debuginfo|debugsymbols/.test(
      name,
    )
  )
    return null;
  if (
    /(^|[._-])(src|sources?|symbols?|debug|pdb|sdk|dev|devel|update[r]?|delta|signature|unsigned-debug|test|tests|sbom|checksums?|md5|sums?|headless)([._-]|$)/.test(
      name,
    )
  )
    return null;
  if (id === "ente/ente" && !/photos/.test(name)) return null;
  if (/^onlyoffice-desktopeditors-help[._-]/.test(name)) return null;
  if (/^(?:vscodium-reh|localsend-cli|harper-ls)[-_.]/.test(name)) return null;
  const format = name.match(/\.(tar\.(?:gz|xz|bz2|zst)|[a-z0-9]+)$/)?.[1];
  if (!format) return null;
  // PhotoDemon distributes a Windows portable ZIP without a platform marker.
  const platform = Object.hasOwn(formats, format)
    ? formats[format]
    : id === "tannerhelland/photodemon" &&
        /^photodemon-[0-9.]+\.zip$/.test(name)
      ? "windows"
      : /^(zip|7z|tar\.[a-z0-9]+|tgz)$/.test(format)
        ? inferPlatform(name)
        : undefined;
  if (!platform) return null;
  const sha256 = file.digest
    ?.match(/^sha256:([0-9a-f]{64})$/i)?.[1]
    .toLowerCase();
  return {
    name: file.name,
    url,
    size: file.size,
    platform,
    arch: arch(name),
    format,
    ...(sha256 ? { sha256 } : {}),
    downloads: file.downloadCount,
    recommended: false,
  };
}

const priority = [
  "exe",
  "dmg",
  "appimage",
  "apk",
  "ipa",
  "msi",
  "pkg",
  "deb",
  "msix",
  "rpm",
  "flatpak",
];
function rank(asset: Asset) {
  const i = priority.indexOf(asset.format);
  const portable = /portable|\.paf\.exe/i.test(asset.name)
    ? priority.length + 1
    : 0;
  return portable + (i === -1 ? priority.length : i);
}

export function classifyAssets(files: FileInfo[], id: string) {
  const assets = files
    .flatMap((file) => classifyAsset(file, id) ?? [])
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        b.downloads - a.downloads ||
        a.name.localeCompare(b.name, "en"),
    );
  const seen = new Set<string>();
  const known = new Set(
    assets.filter((asset) => asset.arch !== "unknown").map((a) => a.platform),
  );
  for (const asset of assets) {
    // The UI has no labels for e.g. ARMv7 or RISC-V. Keep those files
    // available without suggesting them to visitors with other CPUs.
    if (
      asset.arch === "unknown" &&
      (known.has(asset.platform) ||
        /riscv|armeabi|armhf|armel|arm32|armv[4-7]|arm[._-]|ppc|s390|loongarch|mips|linux32/i.test(
          asset.name,
        ))
    )
      continue;
    const key = asset.platform + "-" + asset.arch;
    asset.recommended = !seen.has(key);
    seen.add(key);
  }
  return assets;
}
