import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyAsset, classifyAssets } from "../scripts/assets";

const id = "localsend/localsend";
test("unsupported CPU builds remain available without a recommendation", () => {
  for (const name of [
    "llmfit-v1.1.27-riscv64gc-unknown-linux-gnu.tar.gz",
    "Fladder-Android-0.12.1-armeabi-v7a.apk",
    "LocalSend-1.19.1-android-arm32v7.apk",
    "tabby-1.0.238-linux-armv7l.AppImage",
    "codium_1.143.17232_ppc64el.deb",
  ]) {
    const [asset] = classifyAssets([file(name)], id);
    assert.equal(asset.recommended, false, name);
  }
  const apk = file("app-release.apk");
  const arm = file("LocalSend-1.19.1-android-arm64v8.apk");
  assert.equal(classifyAssets([apk], id)[0].recommended, true);
  assert.deepEqual(
    classifyAssets([apk, arm], id)
      .filter((a) => a.recommended)
      .map((a) => a.arch),
    ["arm64"],
  );
});
test("only the PhotoDemon repository gives its platform-free ZIP a Windows label", () => {
  const zip = file("PhotoDemon-2025.12.zip");
  assert.equal(classifyAsset(zip, id), null);
  const repo = "tannerhelland/photodemon";
  zip.downloadUrl = zip.downloadUrl.replace("LocalSend/LocalSend", repo);
  assert.equal(classifyAsset(zip, repo)?.platform, "windows");
});

test("Alacritty installer outranks the portable exe", () => {
  const [best, other] = classifyAssets(
    [
      file("Alacritty-v0.17.0-portable.exe"),
      file("Alacritty-v0.17.0-installer.msi"),
    ],
    id,
  );
  assert.equal(best.format, "msi");
  assert.ok(best.recommended && !other.recommended);
});
function file(name: string) {
  return {
    name,
    downloadUrl:
      "https://github.com/LocalSend/LocalSend/releases/download/v1.19.1/" +
      name,
    size: 75000,
    downloadCount: 10,
    digest: "sha256:" + "AB".repeat(32),
  };
}
test("release filenames distinguish platforms and CPU families", () => {
  for (const [name, platform, arch, format] of [
    ["LocalSend-1.19.1-android-arm64v8.apk", "android", "arm64", "apk"],
    ["AppFlowy-0.16.0-linux-x86_64.AppImage", "linux", "x64", "appimage"],
    ["OBS-Studio-33.0.3-macOS-Intel.dmg", "macos", "x64", "dmg"],
    ["ShareX-22.5.0-setup-x64.exe", "windows", "x64", "exe"],
    ["Logseq-darwin-x64-2.0.4.zip", "macos", "x64", "zip"],
    ["dbeaver-ce-26.3.1-linux-aarch64.tar.gz", "linux", "arm64", "tar.gz"],
    ["Greenshot-INSTALLER-1.3.328-RELEASE.exe", "windows", "unknown", "exe"],
  ]) {
    const a = classifyAsset(file(name), id);
    assert.deepEqual(
      [a?.platform, a?.arch, a?.format, a?.sha256],
      [platform, arch, format, "ab".repeat(32)],
      name,
    );
  }
});
test("reject updates, signatures, source, symbols and unsafe URLs", () => {
  for (const name of [
    "desktop-update.json",
    "latest-arm64-mac.yml",
    "KeePassXC-2.8.0-x64.msi.sig",
    "Flameshot-15.0.0-macos-arm64.dmg.sha256sum",
    "OBS-Studio-33.0.3-macOS-Intel-dSYMs.tar.xz",
    "VSCodium-1.143.17232-src.tar.gz",
    "LosslessCut-win-x64-DONT-USE-THIS-FILE.appx",
    "mpv-v0.42.0-aarch64-pc-windows-msvc-pdb.zip",
    "syncthing-freebsd-386-v2.2.0.tar.gz",
  ]) {
    assert.equal(classifyAsset(file(name), id), null, name);
  }
  for (const host of [
    "http://github.com",
    "https://github.com.evil.test",
    "https://github.com@evil.test",
    "https://example.org",
    "https://user@github.com",
  ]) {
    const f = file("LocalSend-1.19.1-android-x64.apk");
    assert.equal(
      classifyAsset(
        {
          ...f,
          downloadUrl: f.downloadUrl.replace("https://github.com", host),
        },
        id,
      ),
      null,
    );
  }
});
test("recommend one installer per platform and arch, never guess the digest", () => {
  const assets = classifyAssets(
    [
      file("OBS-Studio-33.0.3-Windows-x64.zip"),
      { ...file("ShareX-22.5.0-setup-x64.exe"), digest: null },
      file("PowerToysSetup-0.103.3551.0-arm64.exe"),
    ],
    id,
  );
  assert.equal(assets.filter((a) => a.recommended).length, 2);
  assert.equal(assets.find((a) => a.format === "zip")?.recommended, false);
  assert.equal(
    assets.find((a) => a.name.startsWith("ShareX"))?.sha256,
    undefined,
  );
});
