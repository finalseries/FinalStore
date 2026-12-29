import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllApps, getLanguages, getTags } from "../lib/catalog";
import firstListed from "../data/first-listed.json";
import { releaseLink } from "../scripts/assets";

test("all published entries have consistent metadata and verified release URLs", () => {
  const dates: Record<string, string> = firstListed;
  const tags = new Set(getTags("zh").map((t) => t.id));
  for (const app of getAllApps("zh")) {
    assert.match(app.addedAt, /^\d{4}-\d{2}-\d{2}$/, app.id);
    assert.equal(dates[app.id], app.addedAt, app.id);
    assert.ok(app.language === null || app.language.length > 0, app.id);
    assert.ok(
      app.tags.length <= 6 && app.tags.every((id) => tags.has(id)),
      app.id,
    );
    assert.equal(new Set(app.tags).size, app.tags.length, app.id);
    assert.ok(app.history.length <= 10, app.id);
    assert.equal(
      new Set(app.history.map((r) => r.url)).size,
      app.history.length,
      app.id,
    );
    if (app.release)
      assert.ok(
        app.history.some((r) => r.url === app.release?.url),
        app.id,
      );
    for (const [i, release] of app.history.entries()) {
      assert.ok(releaseLink(release.url, app.id, "tag"), app.id);
      if (i > 0)
        assert.ok(
          app.history[i - 1].publishedAt >= release.publishedAt,
          app.id,
        );
    }
    for (const guide of app.reading) {
      assert.match(
        guide.url,
        /^https:\/\/hiwiki\.org\/zh\/articles\/[a-z0-9-]+\/$/,
      );
      assert.ok(guide.label.trim().length > 0);
    }
  }
});

test("language and tag filters count apps and omit unused values", () => {
  const apps = getAllApps("en");
  for (const list of [getTags("en"), getLanguages()]) {
    for (const [i, item] of list.entries()) {
      assert.ok(item.count > 0 && (!i || item.count <= list[i - 1].count));
      assert.equal(
        item.count,
        apps.filter((app) =>
          "id" in item
            ? app.tags.includes(item.id)
            : app.language === item.name,
        ).length,
      );
    }
  }
});
