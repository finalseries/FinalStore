import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllApps, getProducts } from "../lib/catalog";
import { https, releaseLink } from "../scripts/assets";

test("committed catalog has valid links, IDs, products and download choices", () => {
  const apps = getAllApps();
  const byId = new Map(apps.map((app) => [app.id, app]));
  const products = new Map(
    getProducts().map((product) => [product.slug, product]),
  );
  assert.equal(byId.size, apps.length);
  for (const app of apps) {
    assert.equal(app.id, (app.owner + "/" + app.repo).toLowerCase());
    assert.equal(
      app.repoUrl,
      "https://github.com/" + app.owner + "/" + app.repo,
    );
    assert.ok(app.license && app.license !== "NOASSERTION", app.id);
    for (const slug of app.alternativeTo) {
      assert.ok(products.get(slug)?.appIds.includes(app.id), app.id);
    }
    for (const link of [
      app.homepage,
      app.icon,
      ...app.screenshots,
      ...app.sources.map((s) => s.url),
    ]) {
      if (link !== null) assert.ok(https(link), app.id);
    }
    if (app.release)
      assert.ok(releaseLink(app.release.url, app.id, "tag"), app.id);
    const groups = new Set<string>();
    const recommended = new Set<string>();
    for (const file of app.assets) {
      assert.ok(
        app.release && releaseLink(file.url, app.id, "download"),
        file.url,
      );
      if (file.sha256) assert.match(file.sha256, /^[0-9a-f]{64}$/);
      const key = file.platform + "/" + file.arch;
      if (file.arch !== "unknown") groups.add(key);
      if (file.recommended) {
        if (file.arch === "unknown") {
          assert.ok(
            !app.assets.some(
              (a) => a.platform === file.platform && a.arch !== "unknown",
            ),
            file.name,
          );
          groups.add(key);
        }
        assert.ok(!recommended.has(key), app.id + " " + key);
        recommended.add(key);
      }
    }
    assert.deepEqual(recommended, groups);
  }
  for (const product of products.values()) {
    assert.ok(product.appIds.length > 0, product.slug);
    for (const id of product.appIds) {
      assert.ok(
        byId.get(id)?.alternativeTo.includes(product.slug),
        product.slug,
      );
    }
  }
});
