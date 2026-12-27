import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getAlternatives,
  getApp,
  getProducts,
  getSummaries,
  getRelated,
  getRising,
} from "../lib/catalog";
import { searchApps } from "../lib/catalog/search";

const apps = getSummaries();
const search = (query: string) =>
  searchApps(apps, getProducts(), query).map((app) => app.id);

test("search includes product aliases, Chinese labels and mixed case repo ids", () => {
  assert.ok(search("Ｎｏｔｉｏｎ").includes("appflowy-io/appflowy"));
  assert.ok(search("相簿").includes("immich-app/immich"));
  assert.ok(search("印象筆記").includes("laurent22/joplin"));
  assert.ok(search("LoCalSend/LocalSend").includes("localsend/localsend"));
  assert.ok(search("螢幕 GIF").includes("sharex/sharex"));
  assert.equal(search(" ").length, apps.length);
});
test("read API strips detail fields and follows product ranking", () => {
  const sharex = getApp("ShareX", "ShareX")!;
  assert.ok(sharex.summary);
  assert.equal(getApp("missing", "repo"), null);
  assert.ok(apps.every((a) => !("assets" in a || "summary" in a)));
  assert.ok(getRelated(sharex, 1)[0].alternativeTo.includes("snagit"));
  assert.deepEqual(
    getAlternatives("snagit").map((a) => a.id),
    getProducts().find((p) => p.slug === "snagit")?.appIds,
  );
  if (apps.every((app) => app.starsWeek === null))
    assert.equal(getRising(), null);
});
