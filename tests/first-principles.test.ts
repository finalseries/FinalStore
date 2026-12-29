import assert from "node:assert/strict";
import { test } from "node:test";

import { getAllApps, getApp, getProducts, getSummaries } from "../lib/catalog";
import { searchApps, searchProducts } from "../lib/catalog/search";
import { acquisitionLabel, choosePlatformAssets, isReadyToUse, resolveGetAction } from "../lib/get-action";
import { barePath, localePath } from "../lib/i18n";
import { labels } from "../lib/labels";
import { getRankings } from "../lib/rank";

const DEVICE_IDS = ["windows", "macos", "linux", "android", "ios"] as const;

const summaries = getSummaries("zh");
const products = getProducts("zh");
const allApps = getAllApps("zh");

test("searchApps ranks exact/primary matches above incidental matches and expands spoken synonyms accurately", () => {
  const photo = searchApps(summaries, products, "相簿").map((a) => a.id);
  const immichIdx = photo.indexOf("immich-app/immich");
  const kioskIdx = photo.indexOf("damongolding/immich-kiosk");
  assert.ok(immichIdx !== -1 && immichIdx < 3, `Expected immich near top, got index ${immichIdx}`);
  if (kioskIdx !== -1) assert.ok(immichIdx < kioskIdx, "Immich should rank above Immich Kiosk");

  // Replaced-product alias ("Word" -> Microsoft Office) outranks incidental app-name prefix ("Word Atlas")
  const word = searchApps(summaries, products, "word").map((a) => a.id);
  const libreIdx = word.indexOf("libreoffice/core");
  const atlasIdx = word.indexOf("s-m-quadri/word-atlas");
  assert.ok(libreIdx !== -1, "LibreOffice should match 'word'");
  if (atlasIdx !== -1) assert.ok(libreIdx < atlasIdx, "LibreOffice should rank above Word Atlas for 'word'");

  // Spoken synonyms
  for (const term of ["剪片", "剪影片", "影片編輯"]) {
    assert.ok(searchApps(summaries, products, term).length >= 3, `Synonym '${term}' should find video editors`);
  }
  const retouch = searchApps(summaries, products, "修圖").map((a) => a.id);
  assert.ok(retouch.includes("gnome/gimp"), "'修圖' should find GIMP");
  if (retouch.includes("excalidraw/excalidraw")) {
    assert.ok(retouch.indexOf("gnome/gimp") < retouch.indexOf("excalidraw/excalidraw"));
  }
  assert.ok(searchApps(summaries, products, "去背").some((a) => a.id === "danielgatis/rembg"), "'去背' should find rembg");

  const matchedProducts = searchProducts(products, "雲端相簿");
  assert.ok(matchedProducts.some((p) => p.slug === "google-photos"), "searchProducts should match product kind");
});

test("choosePlatformAssets prefers unlabeled mainstream installers over ARM64-only builds on Windows and Linux", () => {
  const brave = getApp("zh", "brave", "brave-browser")!;
  const winFiles = choosePlatformAssets(brave.assets, "windows");
  assert.equal(winFiles.length, 1);
  assert.notEqual(winFiles[0].arch, "arm64", `Expected x64/unlabeled Brave installer, got ${winFiles[0].name}`);
  assert.equal(winFiles[0].name, "BraveBrowserStandaloneSetup.exe");
});

test("isReadyToUse and resolveGetAction handle self-hosted+mobile, missing homepage, web-only, and neutral SSR", () => {
  // 1. Self-hosted services with companion mobile apps (Immich, DocuSeal) require a server first
  const immich = getApp("zh", "immich-app", "immich")!;
  assert.equal(isReadyToUse(immich), false);
  assert.equal(acquisitionLabel("zh", immich), "需自架主機（有手機 App）");
  const immichOnWin = resolveGetAction("zh", immich, "windows");
  assert.equal(immichOnWin.kind, "external");
  assert.equal(immichOnWin.label, "看架設與安裝說明");

  // 2. Neutral SSR state (device === null) never hardcodes a single OS binary into static HTML
  const localSend = getApp("zh", "localsend", "localsend")!;
  const ssrAction = resolveGetAction("zh", localSend, null);
  assert.equal(ssrAction.kind, "choose-platform");
  assert.equal(ssrAction.label, "選擇系統下載");

  // 3. iPhone visitor on LocalSend (supports iOS via App Store, not GitHub asset)
  const localSendIos = resolveGetAction("zh", localSend, "ios");
  assert.equal(localSendIos.kind, "external");
  assert.match(localSendIos.label, /官網.*iOS/);

  // 4. Web-only app with homepage === null (e.g. uBlock Origin) never says "沒有 Windows 版" or "前往官網"
  const ublock = allApps.find((a) => a.platforms.includes("web") && !a.platforms.includes("selfhosted") && !a.homepage);
  if (ublock) {
    const winUblock = resolveGetAction("zh", ublock, "windows");
    assert.equal(winUblock.kind, "external");
    assert.doesNotMatch(winUblock.label, /官網/);
  }

  // 5. iPhone visitor on a Windows-only desktop app gets 'unsupported'
  const windowsOnly = allApps.find(
    (a) =>
      a.platforms.includes("windows") &&
      !a.platforms.includes("ios") &&
      !a.platforms.includes("web") &&
      !a.platforms.includes("selfhosted") &&
      a.assets.length > 0,
  )!;
  assert.equal(resolveGetAction("zh", windowsOnly, "ios").kind, "unsupported");
});

test("English actions and labels contain no Chinese text", () => {
  const han = /\p{Script=Han}/u;
  for (const app of getAllApps("en")) {
    for (const device of [...DEVICE_IDS, null]) {
      const action = resolveGetAction("en", app, device);
      const text = action.kind === "unsupported" ? action.supportedText : action.label + action.note;
      // Version names come from the projects themselves.
      assert.doesNotMatch(text.replace(app.version ?? "", ""), han, app.id);
    }
    assert.doesNotMatch(acquisitionLabel("en", app), han, app.id);
  }
  for (const ranking of getRankings("en")) {
    assert.doesNotMatch(ranking.title + ranking.description, han);
    for (const app of ranking.apps) assert.doesNotMatch(ranking.value(app).replace(app.version ?? "", ""), han, app.id);
  }
  assert.equal(labels.en.stars(57848), "57.8k stars");
  assert.equal(labels.zh.stars(57848), "5.8 萬星");
});

test("addresses map between the two languages", () => {
  assert.equal(localePath("en", "/apps/"), "/apps/");
  assert.equal(localePath("zh", "/apps/"), "/zh/apps/");
  assert.equal(localePath("zh", "https://github.com/"), "https://github.com/");
  assert.equal(barePath("/zh/"), "/");
  assert.equal(barePath("/zh"), "/");
  assert.equal(barePath("/zh/apps/zhihu/x/"), "/apps/zhihu/x/");
  assert.equal(barePath("/zhihu/"), "/zhihu/");
});
