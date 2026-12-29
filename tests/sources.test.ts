import { test } from "node:test";
import assert from "node:assert/strict";
import { getAllApps, getRecentlyRecommended } from "../lib/catalog";
import {
  parseAwesome,
  parseHello,
  parseWeekly,
  issues,
  type IssueCache,
  parseOpen,
  mentions,
} from "../scripts/sources";

test("source labels keep the issue number and ranking in both languages", () => {
  const english = getAllApps("en");
  const chinese = getAllApps("zh");
  for (const [i, app] of english.entries()) {
    for (const [j, { source, label, url }] of app.sources.entries()) {
      const zh = chinese[i].sources[j];
      assert.equal(zh.url, url);
      assert.equal(zh.source, source);
      if (source === "hellogithub") {
        const issue = Number(url.match(/HelloGitHub(\d+)\.md$/)?.[1]);
        assert.ok(issue, url);
        assert.equal(label, "HelloGitHub issue " + issue);
        assert.equal(zh.label, "HelloGitHub 第 " + issue + " 期");
      } else if (source === "ruanyifeng") {
        const issue = Number(url.match(/issue-(\d+)\.md$/)?.[1]);
        assert.ok(issue, url);
        assert.equal(label, "Ruan Yifeng's Weekly issue " + issue);
        assert.equal(zh.label, "阮一峰週刊第 " + issue + " 期");
      } else {
        assert.equal(zh.label, label);
      }
    }
  }
  const ranked = getRecentlyRecommended("en").map((app) => app.id);
  assert.ok(ranked.length);
  assert.deepEqual(ranked, getRecentlyRecommended("zh").map((app) => app.id));
});

test("weekly accepts numbered project links only in dedicated sections", () => {
  const body = [
    "## 新闻",
    "1、[Stalwart](https://github.com/not/news)",
    "## 工具",
    "1、[Stalwart](https://github.com/stalwartlabs/mail-server)",
    "讀者 [project](https://github.com/not/featured)",
    "2、[投稿](https://github.com/ruanyf/weekly/issues/1)",
    "3、[name](https://github.com/example/repo/blob/main/article.md)",
    "4、[name](https://github.com/ruanyf/weekly)",
    "5、[name](https://github.com.example.com/bad/repo)",
    "## 资源",
    "1、[Resource](https://github.com/SomeOrg/SomeApp/)",
    "## 软件",
    "2、[App](https://github.com/SomeOrg/SomeApp)",
    "## 一句话新闻",
    "1、[old](https://github.com/not/project)",
  ].join("\n");
  assert.deepEqual(parseWeekly(body), [
    "stalwartlabs/mail-server",
    "someorg/someapp",
  ]);
});

test("archives fetch only new issues and preserve HelloGitHub zero padding", async () => {
  const calls: string[] = [];
  const cache: IssueCache = { "1": ["one/app"] };
  const load = async (url: string) => {
    calls.push(url);
    return url.includes("/contents/")
      ? JSON.stringify([
          { name: "HelloGitHub01.md" },
          { name: "HelloGitHub02.md" },
        ])
      : "1、[app](https://hellogithub.com/periodical/statistics/click?target=https://github.com/Two/App)";
  };
  const first = await issues("hellogithub", cache, load);
  assert.equal(calls.length, 2);
  assert.match(first.get("one/app")![0].url, /HelloGitHub01\.md$/);
  assert.deepEqual(cache["2"], ["two/app"]);
  await issues("hellogithub", cache, load);
  assert.equal(calls.length, 3);
});

test("a broken issue cannot partially update the archive", async () => {
  const cache: IssueCache = { "1": ["old/app"] };
  await assert.rejects(
    issues("ruanyifeng", cache, async (url) => {
      if (url.includes("/contents/"))
        return JSON.stringify(
          [1, 2, 3].map((i) => ({ name: "issue-" + i + ".md" })),
        );
      if (url.includes("issue-2")) throw Error("timeout");
      return "## 工具\n1、[test](https://github.com/new/app)";
    }),
  );
  assert.deepEqual(cache, { "1": ["old/app"] });
  const old = {
    source: "ruanyifeng" as const,
    label: "阮一峰週刊第 1 期",
    url: "https://github.com/ruanyf/weekly/blob/master/docs/issue-1.md",
  };
  assert.deepEqual(mentions(new Map(), ["old/app"], "Old", [old]), [old]);
});

test("OpenAlternative uses reviewed display aliases without prefix matching", () => {
  const feed = parseOpen(
    "- [Bitwarden](https://openalternative.co/bitwarden)\n- [Polar](https://openalternative.co/polar)",
  );
  const sources = new Map([["openalternative" as const, feed]]);
  assert.equal(
    mentions(sources, ["bitwarden/android"], "Bitwarden Android", []).length,
    1,
  );
  assert.deepEqual(mentions(sources, ["agersant/polaris"], "Polaris", []), []);
  const homonym = parseOpen("- [Buzz](https://openalternative.co/buzz)");
  assert.deepEqual(
    mentions(
      new Map([["openalternative", homonym]]),
      ["chidiwilliams/buzz"],
      "Buzz",
      [],
    ),
    [],
  );
});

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
