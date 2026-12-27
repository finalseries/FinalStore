import { test } from "node:test";
import assert from "node:assert/strict";
import type { AppSummary } from "../lib/catalog/types";
import { startWalk, walkReducer, type Pool, type Walk } from "../lib/explore";

const app = (id: string, category: string, platforms: string[]) =>
  ({ id, category, platforms }) as unknown as AppSummary;
const apps = [
  app("a/1", "games", ["windows"]),
  app("a/2", "games", ["android"]),
  app("a/3", "notes", ["windows"]),
  app("a/4", "notes", ["windows", "android"]),
  app("a/5", "media", ["linux"]),
];
let n = 0;
const pool: Pool = { apps, hasPicture: (id) => id !== "a/5", random: () => (n = (n * 7 + 0.31) % 1) };
const none = { category: null, platform: null };
const fresh = () => startWalk(pool, { saved: null, seen: [], wanted: null });
const next = (w: Walk) => walkReducer(pool, w, { type: "next" });
const back = (w: Walk) => walkReducer(pool, w, { type: "previous" });

test("every app comes up once, then the walk ends", () => {
  let walk = fresh();
  const shown = [];
  while (walk.at < walk.trail.length) {
    shown.push(walk.trail[walk.at]);
    walk = next(walk);
  }
  assert.deepEqual([...shown].sort(), apps.map((a) => a.id));
  assert.equal(next(walk), walk);
  assert.equal(back(walk).trail[back(walk).at], shown.at(-1));
});

test("going back and forward again shows the same apps", () => {
  const start = fresh();
  const third = next(next(start));
  assert.equal(back(back(third)).trail[0], start.trail[0]);
  const again = next(next(back(back(third))));
  assert.equal(again.trail[again.at], third.trail[third.at]);
  assert.equal(back(start), start);
});

test("a filter keeps a matching app and replaces one that does not match", () => {
  const walk = startWalk(pool, { saved: null, seen: [], wanted: "a/3" });
  const notes = { category: "notes", platform: null } as const;
  const same = walkReducer(pool, walk, { type: "filter", filters: notes });
  assert.equal(same.trail[same.at], "a/3");
  assert.equal(next(same).trail[next(same).at], "a/4");
  const games = walkReducer(pool, walk, { type: "filter", filters: { category: "games", platform: "android" } });
  assert.equal(games.trail[games.at], "a/2");
  assert.equal(back(games).trail[back(games).at], "a/3");
});

test("a filter without matches ends at once and another one continues", () => {
  const start = startWalk(pool, { saved: null, seen: [], wanted: "a/1" });
  const empty = walkReducer(pool, start, { type: "filter", filters: { category: "media", platform: "ios" } });
  assert.equal(empty.trail[empty.at], undefined);
  const media = walkReducer(pool, empty, { type: "filter", filters: { category: "media", platform: null } });
  assert.equal(media.trail[media.at], "a/5");
  const single = walkReducer(pool, next(media), { type: "restart" });
  assert.equal(single.trail[single.at], "a/5");
});

test("restarting brings back only the apps that match the filters", () => {
  const filters = { category: "games", platform: null } as const;
  const done = startWalk(pool, { saved: null, seen: apps.map((a) => a.id), wanted: null, filters });
  assert.equal(done.trail[done.at], undefined);
  const again = walkReducer(pool, done, { type: "restart" });
  assert.ok(again.trail[again.at].match(/^a\/[12]$/));
  assert.ok(again.seen.has("a/3"));
});

test("an earlier walk continues, and unknown apps reset it", () => {
  const saved = { trail: ["a/1", "a/2", "a/3"], at: 1, filters: none };
  const kept = startWalk(pool, { saved, seen: ["a/1", "a/2"], wanted: "a/2" });
  assert.deepEqual([kept.at, kept.trail], [1, saved.trail]);
  const linked = startWalk(pool, { saved, seen: ["a/1", "a/2"], wanted: "a/5" });
  assert.equal(linked.trail[linked.at], "a/5");
  assert.equal(back(linked).trail[back(linked).at], "a/2");
  const reset = startWalk(pool, { saved: { ...saved, trail: ["gone/app"], at: 0 }, seen: [], wanted: null });
  assert.ok(!reset.trail.includes("gone/app"));
});
