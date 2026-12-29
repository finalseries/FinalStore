import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog, curatedSchema, type Curated } from "../scripts/catalog";
import {
  fetchFacts,
  HttpError,
  withRetry,
  type Facts,
} from "../scripts/github";
import { topicTags, releaseHistory } from "../scripts/metadata";

const now = "2026-11-30T12:00:00Z";
function fixture(i: number): Curated {
  return {
    repo: "test/repo" + i,
    name: "Test " + i,
    category: "system",
    platforms: ["windows"],
    tagline: "測試",
    summary: "測試。測試。",
    taglineEn: "Check sample data " + i,
    summaryEn: "Test " + i + " checks sample data.",
    alternativeTo: [],
  };
}
function facts(nameWithOwner: string): Facts {
  return {
    nameWithOwner,
    description: null,
    homepageUrl: "javascript:alert(1)",
    isArchived: false,
    pushedAt: now,
    owner: { __typename: "User", avatarUrl: "https://example.com/avatar" },
    stargazerCount: 12,
    licenseInfo: { spdxId: "MIT" },
    primaryLanguage: null,
    repositoryTopics: { nodes: [] },
    releases: { nodes: [] },
    latestRelease: null,
  };
}
function input() {
  const curated = Array.from({ length: 10 }, (_, i) => fixture(i));
  return {
    curated,
    products: [],
    facts: new Map(curated.map((c) => [c.repo, facts(c.repo)])),
    sources: new Map(),
    now,
  };
}

test("curated media checks exact hosts, paths, video IDs and terminal text", () => {
  const valid = (fields: Partial<Curated>) =>
    curatedSchema.safeParse([
      { ...fixture(0), homepage: "https://app.test/", ...fields },
    ]).success;
  const attachment = "https://github.com/user-attachments/assets/abc";
  for (const url of [
    attachment,
    "https://github.com/a/b/raw/main/app.png",
    "https://github.com/a/b/assets/1/file",
    "https://raw.githubusercontent.com/a/b/main/app.png",
    "https://user-images.githubusercontent.com/a/b.png",
    "https://dl.flathub.org/app.png",
    "https://is1-ssl.mzstatic.com/app.png",
    "https://f-droid.org/repo/app.png",
    "https://app.test/app.png",
    "https://cdn.app.test/app.png",
  ])
    assert.ok(valid({ screenshots: [url] }), url);
  for (const url of [
    "http://app.test/a",
    "https://fakeapp.test/a",
    "https://app.test.evil.test/a",
    "https://user@app.test/a",
    "https://repository-images.githubusercontent.com/a",
    "https://private-user-images.githubusercontent.com/a",
    "https://github.com/a/b/blob/main/a",
    "https://github.com/user-attachments/b",
    "https://f-droid.org/foo",
    "https://mzstatic.com/foo",
  ])
    assert.ok(!valid({ screenshots: [url] }), url);
  assert.ok(!valid({ screenshots: [attachment, attachment] }));
  assert.ok(
    !valid({ screenshots: [1, 2, 3, 4, 5].map((i) => attachment + i) }),
  );
  const watch = "https://www.youtube.com/watch?v=ab_CDef-123";
  for (const video of [
    attachment,
    watch,
    "https://app.test/example.mov",
    "https://github.com/a/b/raw/main/a.webm",
    "https://github.com/a/b/assets/1/file-id",
    "https://raw.githubusercontent.com/a/b/main/x.mp4?x=1",
  ])
    assert.ok(valid({ video }), video);
  for (const video of [
    watch + "d",
    watch.slice(0, -1),
    watch + "&t=3",
    watch.replace("www.", ""),
    "https://app.test/a.avi",
    "https://app.test/a?x=.mp4",
    "https://elsewhere.test/a.mp4",
    "https://github.com/a/b/raw/main/a",
  ])
    assert.ok(!valid({ video }), video);
  assert.ok(valid({ demo: "https://external.test/live" }));
  for (const demo of [
    "https://github.com/a/b",
    "http://app.test/",
    "https://u:p@app.test/",
  ])
    assert.ok(!valid({ demo }), demo);
  assert.ok(
    valid({
      example: {
        command: "查".repeat(200),
        output: "\n".repeat(13) + "字".repeat(1187),
      },
    }),
  );
  for (const command of ["", "a\nb", "a\tb", "a\u2028b", "x".repeat(201)])
    assert.ok(!valid({ example: { command } }));
  for (const output of [
    "\n".repeat(14),
    "a\rb",
    "\u001b[32m",
    "\u007f",
    "x".repeat(1201),
  ])
    assert.ok(!valid({ example: { command: "tool", output } }));
});

test("ingest refreshes reviewed media even on cached records and omits absent fields", () => {
  const data = input();
  const media = {
    screenshots: ["https://dl.flathub.org/screen.png"],
    video: "https://github.com/user-attachments/assets/video",
    demo: "https://demo.test/",
    example: { command: "tool", output: "OK" },
  };
  const original = data.curated[0];
  data.curated[0] = { ...original, ...media };
  const { catalog: previous } = buildCatalog(data);
  const [first, second] = previous.apps;
  assert.deepEqual(first, { ...first, ...media });
  data.facts.delete(original.repo);
  data.curated[0] = original;
  const { catalog } = buildCatalog({ ...data, previous });
  for (const app of [second, catalog.apps[0]]) {
    assert.deepEqual(app.screenshots, []);
    for (const key of ["demo", "video", "example"]) assert.ok(!(key in app));
  }
  assert.equal(first.video, media.video);
});

test("ingest keeps both languages for apps, products and tags", () => {
  const data = input();
  const app = data.curated[0];
  app.alternativeTo = ["example"];
  const product = {
    slug: "example",
    name: "Example",
    kind: "筆記",
    kindEn: "notes",
    aliases: [],
  };
  const { catalog } = buildCatalog({ ...data, products: [product] });
  for (const key of ["tagline", "summary", "taglineEn", "summaryEn"] as const) {
    assert.equal(catalog.apps[0][key], app[key]);
  }
  assert.deepEqual(catalog.products, [{ ...product, appIds: [app.repo] }]);
  assert.deepEqual(
    catalog.tags.find((t) => t.id === "note-taking"),
    {
      id: "note-taking",
      label: "筆記",
      labelEn: "Note-taking",
    },
  );
});

test("topics become at most six tags, with synonyms collapsed and generic topics ignored", () => {
  assert.deepEqual(
    topicTags([
      "notes",
      "note-taking",
      "foss",
      "free",
      "awesome",
      "open-source",
      "hacktoberfest",
      "go",
      "golang",
      "cpp",
      "c-plus-plus",
      "linux",
      "windows",
      "markdown",
    ]),
    ["note-taking", "markdown"],
  );
  assert.deepEqual(
    topicTags([
      "pdf",
      "music",
      "audio",
      "ai",
      "privacy",
      "cli",
      "cloud-storage",
    ]),
    ["pdf", "music", "audio", "ai", "privacy", "cli"],
  );
});

test("original listing day survives refresh, rename and removal followed by relisting", () => {
  const data = input();
  const first = buildCatalog({ ...data, now: "2026-11-30T23:30:00Z" });
  assert.equal(first.firstListed["test/repo0"], "2026-12-01");
  data.facts.set("test/repo0", facts("new/app"));
  const next = buildCatalog({
    ...data,
    previous: first.catalog,
    firstListed: first.firstListed,
    now: "2026-12-05T00:00:00Z",
  });
  assert.equal(
    next.catalog.apps.find((a) => a.id === "new/app")!.addedAt,
    "2026-12-01",
  );
  const later = buildCatalog({
    ...data,
    firstListed: next.firstListed,
    now: "2027-01-05T00:00:00Z",
  });
  assert.equal(later.firstListed["new/app"], "2026-12-01");
});

test("history excludes drafts and foreign links, keeps previews and designated release", () => {
  const f = facts("a/b");
  const row = (n: number) => ({
    tagName: "v" + n,
    url: "https://github.com/a/b/releases/tag/v" + n,
    publishedAt: new Date(Date.parse(now) + n * 86400000).toISOString(),
    isPrerelease: true,
    isDraft: false,
  });
  f.releases.nodes = [
    ...Array.from({ length: 11 }, (_, i) => row(i + 1)),
    { ...row(12), isDraft: true },
    { ...row(13), publishedAt: null },
    { ...row(14), url: "https://github.com/not/ours/releases/tag/v14" },
  ];
  const latest = {
    tag: "v0",
    url: row(0).url,
    publishedAt: now,
    prerelease: false,
  };
  const list = releaseHistory(f, "a/b", latest);
  assert.equal(list.length, 10);
  assert.equal(list[0].tag, "v11");
  assert.equal(list[0].prerelease, true);
  assert.deepEqual(list.at(-1), latest);
  f.releases.nodes = [row(1)];
  assert.equal(
    releaseHistory(f, "a/b", { ...latest, url: row(1).url }).length,
    1,
  );
});

test("repository artwork takes precedence and avatars require explicit review", () => {
  const data = input();
  const avatarUrl = "https://avatars.githubusercontent.com/u/123";
  const icon = "https://raw.githubusercontent.com/test/repo0/HEAD/logo.svg";
  for (const f of data.facts.values()) {
    f.owner = { __typename: "Organization", avatarUrl };
  }
  data.curated[0].icon = icon;
  data.curated[0].useOrgIcon = true;
  data.curated[1].useOrgIcon = true;
  data.curated[2].icon = null;
  data.curated[3].useOrgIcon = true;
  data.facts.get("test/repo3")!.owner.__typename = "User";
  const { catalog } = buildCatalog(data);
  const icons = new Map(catalog.apps.map((a) => [a.id, a.icon]));
  assert.equal(icons.get("test/repo0"), icon);
  assert.equal(icons.get("test/repo1"), avatarUrl);
  assert.equal(icons.get("test/repo2"), null);
  assert.equal(icons.get("test/repo3"), null);
  assert.equal(icons.get("test/repo4"), null);
});

test("rename follows canonical id, merges duplicates and remembers old mapping during failure", () => {
  const data = input();
  data.facts.set("test/repo0", facts("New/Name"));
  data.facts.set("test/repo1", facts("New/Name"));
  data.curated[1].platforms = ["linux"];
  const { catalog, aliases } = buildCatalog(data);
  const renamed = catalog.apps.find((a) => a.id === "new/name")!;
  assert.deepEqual(renamed.platforms, ["windows", "linux"]);
  assert.equal(renamed.homepage, null);
  assert.equal(renamed.icon, null);
  assert.equal(catalog.apps.length, 9);
  assert.equal(aliases["test/repo0"], "new/name");
  data.facts.delete("test/repo0");
  const retry = buildCatalog({ ...data, previous: catalog, aliases });
  assert.equal(retry.catalog.apps.length, 9);
});
test("10% missing retains prior record, more aborts even with cached data", () => {
  const data = input();
  const { catalog: previous } = buildCatalog(data);
  data.facts.delete("test/repo0");
  const result = buildCatalog({ ...data, previous });
  assert.deepEqual(result.catalog.apps, previous.apps);
  assert.equal(result.history["2026-11-30"]["test/repo0"], undefined);
  data.facts.delete("test/repo1");
  assert.throws(() => buildCatalog({ ...data, previous }), /10%/);
});
test("archived repositories are deliberately removed, unknown licenses omitted", () => {
  const data = input();
  data.facts.get("test/repo0")!.isArchived = true;
  data.facts.get("test/repo1")!.licenseInfo = null;
  assert.equal(buildCatalog(data).catalog.apps.length, 8);
});
test("stars require the exact date seven days ago and expire after 30 days", () => {
  const data = input();
  const { catalog, history } = buildCatalog({
    ...data,
    history: {
      "2026-10-31": { "test/repo0": 2 },
      "2026-11-01": { "test/repo1": 7 },
      "2026-11-23": { "test/repo0": 9 },
    },
  });
  assert.equal(catalog.apps[0].starsWeek, 3);
  assert.equal(catalog.apps[1].starsWeek, null);
  assert.deepEqual(Object.keys(history), [
    "2026-11-01",
    "2026-11-23",
    "2026-11-30",
  ]);
});
test("GraphQL limits split batches without losing successful aliases", async () => {
  const sizes: number[] = [];
  const names = Array.from({ length: 26 }, (_, i) => "test/repo" + i);
  const result = await fetchFacts(names, async (query) => {
    const matches = [
      ...query.matchAll(/(r\d+):repository\(owner:"test",name:"(repo\d+)"/g),
    ];
    sizes.push(matches.length);
    if (matches.length > 15)
      return { errors: [{ type: "RESOURCE_LIMITS_EXCEEDED" }] };
    return {
      data: Object.fromEntries(
        matches.map(([, key, name]) => [key, facts("test/" + name)]),
      ),
    };
  });
  assert.deepEqual(sizes, [25, 13, 12, 1]);
  assert.equal(result.size, 26);
});
test("a partial GraphQL error cannot replace a good release with null", async () => {
  const result = await fetchFacts(["a/b", "c/d"], async () => ({
    data: { r0: facts("a/b"), r1: facts("c/d") },
    errors: [{ type: "TIMEOUT", path: ["r0", "latestRelease"] }],
  }));
  assert.deepEqual([...result.keys()], ["c/d"]);
});

test("a rate limit waits as long as GitHub asks, a refusal does not repeat", async () => {
  const run = async (errors: Error[], budget?: number) => {
    const waits: number[] = [];
    let calls = 0;
    const send = withRetry(
      async () => {
        calls++;
        const error = errors.shift();
        if (error) throw error;
        return { data: { r0: facts("a/b") } };
      },
      async (seconds) => void waits.push(seconds),
      budget,
    );
    const result = await fetchFacts(["a/b"], send);
    return { found: result.size, calls, waits };
  };
  const limit = () => new HttpError(403);
  assert.deepEqual(await run([limit(), new HttpError(429, 7)]), {
    found: 1,
    calls: 3,
    waits: [60, 7],
  });
  assert.deepEqual(await run([Error("timeout"), new HttpError(502)]), {
    found: 1,
    calls: 3,
    waits: [5, 10],
  });
  assert.deepEqual(await run([new HttpError(401)]), {
    found: 0,
    calls: 1,
    waits: [],
  });
  assert.equal((await run([1, 2, 3, 4].map(limit))).calls, 4);
  assert.deepEqual(await run([limit(), limit()], 90), {
    found: 0,
    calls: 2,
    waits: [60],
  });
});

test("paginate long releases and reject a truncated asset list", async () => {
  const page = {
    nodes: [],
    pageInfo: { hasNextPage: true, endCursor: "next" },
  };
  const repo: Facts = {
    ...facts("a/b"),
    latestRelease: {
      id: "release",
      tagName: "v1",
      publishedAt: now,
      isPrerelease: false,
      url: "https://github.com/a/b/releases/tag/v1",
      releaseAssets: page,
    },
  };
  const first = { data: { r0: repo } };
  const second = {
    data: {
      node: {
        releaseAssets: {
          nodes: [
            {
              name: "Alacritty-v0.17.0-installer.msi",
              size: 1234,
              downloadCount: 80,
              digest: null,
              downloadUrl:
                "https://github.com/a/b/releases/download/v1/Alacritty-v0.17.0-installer.msi",
            },
          ],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    },
  };
  const complete = await fetchFacts(["a/b"], async (q) =>
    q.includes('after:"next"') ? second : first,
  );
  assert.equal(
    complete.get("a/b")?.latestRelease?.releaseAssets.nodes.length,
    1,
  );
  const partial = await fetchFacts(["a/b"], async (q) =>
    q.includes("after:") ? { errors: [{ type: "TIMEOUT" }] } : first,
  );
  assert.equal(partial.size, 0);
});
