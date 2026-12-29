import assert from "node:assert/strict";
import { test } from "node:test";

import type { AppSummary } from "../lib/catalog/types";
import { buildFavoritesMarkdown, encodeFavoritesParam, parseFavoritesParam } from "../lib/favorites-share";

test("favorites share parameter encodes and parses valid owner/repo IDs cleanly", () => {
  const encoded = encodeFavoritesParam([
    "LocalSend/LocalSend",
    "obsproject/obs-studio",
    "localsend/localsend",
    "not-a-valid-id",
    "../../etc/passwd",
  ]);
  assert.equal(encoded, "localsend/localsend,obsproject/obs-studio");
  assert.deepEqual(parseFavoritesParam(encoded), ["localsend/localsend", "obsproject/obs-studio"]);
  assert.deepEqual(parseFavoritesParam(null), []);
  assert.deepEqual(parseFavoritesParam(" , bad , a/b/c "), []);
});

test("buildFavoritesMarkdown groups apps by category and includes links and platforms", () => {
  const sample: AppSummary[] = [
    {
      id: "localsend/localsend",
      owner: "localsend",
      repo: "localsend",
      name: "LocalSend",
      tagline: "同一個網路下互傳檔案",
      icon: null,
      category: "network",
      platforms: ["windows", "macos", "android"],
      alternativeTo: [],
      stars: 52000,
      starsWeek: null,
      license: "MIT",
      version: "v1.16.1",
      updatedAt: "2026-12-01T00:00:00Z",
      sources: [],
      addedAt: "2026-12-28",
      language: "Dart",
      tags: [],
    },
  ];
  const md = buildFavoritesMarkdown("zh", sample, "https://finalseries.github.io/FinalStore/");
  assert.match(md, /# 我的開源軟體裝機清單/);
  assert.match(md, /## 網路與遠端/);
  assert.match(md, /\[LocalSend\]\(https:\/\/finalseries\.github\.io\/FinalStore\/zh\/apps\/localsend\/localsend\/\)/);
  assert.match(md, /Windows、macOS、Android/);

  const en = buildFavoritesMarkdown("en", [{ ...sample[0], tagline: "Send files on the same network" }], "https://example.com");
  assert.match(en, /# My open-source apps\n\n1 app from/);
  assert.match(en, /\(https:\/\/example\.com\/apps\/localsend\/localsend\/\)\*\*: Send files .* \(Windows, macOS, Android · 52k stars\)/);
  assert.doesNotMatch(en, /\p{Script=Han}/u);
});
