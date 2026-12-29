import assert from "node:assert/strict";
import { test } from "node:test";
import { getAllApps, getProducts, getSummaries, getTags } from "../lib/catalog";
import { LANGS } from "../lib/catalog/types";
import products from "../data/products.json";
import tags from "../data/tags.json";
import { https, releaseLink } from "../scripts/assets";
import { mediaSchema } from "../scripts/catalog";

test("committed catalog has valid links, IDs, products and download choices", () => {
  const apps = getAllApps("en");
  const byId = new Map(apps.map((app) => [app.id, app]));
  const products = new Map(
    getProducts("en").map((product) => [product.slug, product]),
  );
  assert.equal(byId.size, apps.length);
  for (const app of apps) {
    assert.equal(app.id, (app.owner + "/" + app.repo).toLowerCase());
    assert.equal(
      app.repoUrl,
      "https://github.com/" + app.owner + "/" + app.repo,
    );
    assert.ok(app.license && app.license !== "NOASSERTION", app.id);
    assert.ok(mediaSchema.safeParse(app).success, app.id + " has invalid media");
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

const han = /\p{Script=Han}/u;
function assertEnglish(text: string, id: string) {
  assert.ok(text?.trim(), id);
  assert.doesNotMatch(text, han, id);
}

test("every product and tag has an English description, including unused entries", () => {
  for (const { slug, kindEn } of products) assertEnglish(kindEn, slug);
  for (const { id, labelEn } of tags) assertEnglish(labelEn, id);
});

test("shown records only include the selected language", () => {
  for (const lang of LANGS) {
    const summaries = new Map(getSummaries(lang).map((s) => [s.id, s]));
    for (const app of getAllApps(lang)) {
      const card = summaries.get(app.id)!;
      assert.equal(card.tagline, app.tagline, app.id);
      assert.deepEqual(card.sources, app.sources, app.id);
      for (const row of [card, app]) {
        assert.ok(!("nameEn" in row || "taglineEn" in row || "summaryEn" in row), app.id);
      }
      if (lang === "en") {
        assertEnglish(app.name, app.id);
        assertEnglish(app.tagline, app.id);
        assertEnglish(app.summary, app.id);
        for (const source of app.sources) assertEnglish(source.label, app.id);
        assert.deepEqual(app.reading, [], app.id);
      }
    }
    for (const product of getProducts(lang)) {
      const row = products.find((p) => p.slug === product.slug)!;
      assert.ok(!("kindEn" in product));
      assert.equal(product.kind, lang === "en" ? row.kindEn : row.kind);
      assert.deepEqual(
        product.aliases,
        lang === "en" ? row.aliases.filter((a) => !han.test(a)) : row.aliases,
      );
      if (lang === "en") assertEnglish(product.kind, product.slug);
    }
    for (const tag of getTags(lang)) {
      const row = tags.find((t) => t.id === tag.id)!;
      assert.ok(!("labelEn" in tag));
      assert.equal(tag.label, lang === "en" ? row.labelEn : row.label);
      if (lang === "en") assertEnglish(tag.label, tag.id);
    }
  }
});
