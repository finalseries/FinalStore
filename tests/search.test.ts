import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getAlternatives,
  getApp,
  getProducts,
  getSummaries,
  getRelated,
  getTags,
  getLanguages,
  getRising,
} from "../lib/catalog";
import { searchApps } from "../lib/catalog/search";

const apps = getSummaries("zh");
const zhProducts = getProducts("zh");
test("browse counts are positive and tag labels are searchable across fields", () => {
  const tags = getTags("zh");
  const langs = getLanguages();
  for (const list of [tags, langs]) {
    assert.ok(list.length);
    assert.ok(
      list.every(
        (item, i) => item.count > 0 && (!i || item.count <= list[i - 1].count),
      ),
    );
  }
  for (const { id, count } of tags)
    assert.equal(count, apps.filter((a) => a.tags.includes(id)).length);
  for (const { name, count } of langs)
    assert.equal(count, apps.filter((a) => a.language === name).length);
  assert.deepEqual(
    searchApps(apps, zhProducts, "ShareX 螢幕截圖", tags).map((a) => a.id),
    ["sharex/sharex"],
  );
});
const search = (query: string) =>
  searchApps(apps, zhProducts, query).map((app) => app.id);

test("search includes product aliases, Chinese labels and mixed case repo ids", () => {
  assert.ok(search("Ｎｏｔｉｏｎ").includes("appflowy-io/appflowy"));
  assert.ok(search("相簿").includes("immich-app/immich"));
  assert.ok(search("印象筆記").includes("laurent22/joplin"));
  assert.ok(search("LoCalSend/LocalSend").includes("localsend/localsend"));
  assert.ok(search("螢幕 GIF").includes("sharex/sharex"));
  assert.equal(search(" ").length, apps.length);
});
test("English search ignores filler words, matches whole words and knows everyday synonyms", () => {
  const list = getSummaries("en");
  const products = getProducts("en");
  const find = (query: string) => searchApps(list, products, query, getTags("en")).map((app) => app.id);
  const near = (query: string, id: string, top = 8) => {
    const at = find(query).indexOf(id);
    assert.ok(at >= 0 && at < top, `${id} should be near the top for "${query}", got ${at}`);
  };
  near("photoshop", "gnome/gimp");
  near("free alternative to Photoshop", "gnome/gimp");
  near("photo library", "immich-app/immich");
  near("password manager", "keepassxreboot/keepassxc");
  near("keepass", "keepassxreboot/keepassxc", 4);
  near("video editing", "kde/kdenlive");
  near("screen recorder", "obsproject/obs-studio");
  near("office", "libreoffice/core", 5);
  assert.ok(!find("word").slice(0, 10).includes("keepassxreboot/keepassxc"), "word must not match password");
  assert.ok(find("notes").includes("laurent22/joplin"));
});
test("read API strips detail fields and follows product ranking", () => {
  const sharex = getApp("zh", "ShareX", "ShareX")!;
  assert.ok(sharex.summary);
  assert.equal(getApp("zh", "missing", "repo"), null);
  assert.ok(apps.every((a) => !("assets" in a || "summary" in a)));
  assert.ok(getRelated("zh", sharex, 1)[0].alternativeTo.includes("snagit"));
  assert.deepEqual(
    getAlternatives("zh", "snagit").map((a) => a.id),
    zhProducts.find((p) => p.slug === "snagit")?.appIds,
  );
  if (apps.every((app) => app.starsWeek === null))
    assert.equal(getRising("zh"), null);
});
