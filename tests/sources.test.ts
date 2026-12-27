import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseAwesome,
  parseHello,
  parseOpen,
  mentions,
} from "../scripts/sources";

test("awesome-selfhosted only uses source_code_url", () => {
  assert.equal(
    parseAwesome(
      "website_url: https://github.com/foo/other\nsource_code_url: https://github.com/Immich-App/Immich.git",
    ),
    "immich-app/immich",
  );
  assert.equal(
    parseAwesome("source_code_url: http://github.com/user/repo"),
    null,
  );
  assert.equal(
    parseAwesome("source_code_url: https://github.com.example.org/a/b"),
    null,
  );
});
test("HelloGitHub uses only unique GitHub click targets", () => {
  const prefix = "https://hellogithub.com/periodical/statistics/click?target=";
  const body = [
    "https://github.com/Flameshot-Org/Flameshot",
    "https%3A%2F%2Fgithub.com%2Fql-win%2Fquicklook",
    "https://github.com/QL-Win/QuickLook/issues",
    "https://github.com.evil.test/a/b",
    "http://github.com/foo/bar",
    "%ZZ",
  ]
    .map((url) => "[link](" + prefix + url + ")")
    .join("\n");
  assert.deepEqual(parseHello(body), [
    "flameshot-org/flameshot",
    "ql-win/quicklook",
  ]);
});
test("a failed feed preserves that source only, curated names match OpenAlternative", () => {
  const map = parseOpen(
    "- [AppFlowy](https://openalternative.co/appflowy) - workspace",
  );
  const old = {
    source: "hellogithub" as const,
    label: "HelloGitHub 第 120 期",
    url: "https://github.com/521xueweihan/HelloGitHub/blob/master/content/HelloGitHub120.md",
  };
  const result = mentions(
    new Map([
      ["openalternative", map],
      ["awesome-selfhosted", new Map()],
    ]),
    ["a/b"],
    "AppFlowy",
    [old],
  );
  assert.deepEqual(
    result.map((x) => x.source),
    ["hellogithub", "openalternative"],
  );
});
