import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

import { challengeOf, parseAccount } from "../lib/account";
import { LANGUAGE_KEY, restoreLanguage } from "../lib/language";
import { site } from "../lib/site";

/** Runs the text of the inline script against a page, and gives the address it opens. */
function open(address: string, lang: string, saved: string | null, { referrer = "", base = "" } = {}) {
  const { origin, pathname, search, hash } = new URL(address);
  let opened: string | null = null;
  const window = {
    localStorage: { getItem: (key: string) => (key === LANGUAGE_KEY ? saved : null) },
    location: { origin, pathname, search, hash, replace: (to: string) => void (opened = to) },
  };
  const document = { referrer, documentElement: { style: {} } };
  runInNewContext(`(${restoreLanguage.toString()})(${JSON.stringify(LANGUAGE_KEY)}, "${lang}", "${base}")`, {
    window,
    document,
  });
  return opened;
}

test("a returning visitor gets the language they picked, on the same page", () => {
  assert.equal(open("https://a.example/", "en", "zh"), "/zh/");
  assert.equal(open("https://a.example/zh/", "zh", "en"), "/");
  assert.equal(open("https://a.example/apps/?q=x#top", "en", "zh"), "/zh/apps/?q=x#top");
  const base = "/FinalStore";
  assert.equal(open("https://a.example/FinalStore/apps/", "en", "zh", { base }), "/FinalStore/zh/apps/");
  assert.equal(open("https://a.example/FinalStore/zh/", "zh", "en", { base }), "/FinalStore/");
  const elsewhere = { base, referrer: "https://a.example/OtherSite/" };
  assert.equal(open("https://a.example/FinalStore/", "en", "zh", elsewhere), "/FinalStore/zh/");
});

test("the page stays as it is without a different choice, or when opened from this site", () => {
  for (const saved of [null, "en", "fr", ""]) assert.equal(open("https://a.example/", "en", saved), null);
  assert.equal(open("https://a.example/zh/", "zh", "zh"), null);
  assert.equal(open("https://a.example/zh/", "zh", "en", { referrer: "https://a.example/apps/" }), null);
});

test("sign-in is off unless the build names an account site", () => {
  assert.equal(site.accountUrl, null);
});

test("the sign-in challenge is the verifier's SHA-256, and damaged saved accounts count as signed out", async () => {
  assert.equal(await challengeOf("abc"), createHash("sha256").update("abc").digest("base64url"));
  for (const raw of [null, "", "{", "null", "[]", '{"token":"t"}', '{"token":1,"name":"n"}'])
    assert.equal(parseAccount(raw), null);
  assert.deepEqual(parseAccount('{"token":"t","name":"n","language":"fr"}'), { token: "t", name: "n", language: null });
});
