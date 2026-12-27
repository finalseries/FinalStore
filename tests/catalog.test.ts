import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog, type Curated } from "../scripts/catalog";
import { fetchFacts, type Facts } from "../scripts/github";

const now = "2026-11-30T12:00:00Z";
function fixture(i: number): Curated {
  return {
    repo: "test/repo" + i,
    name: "Test " + i,
    category: "system",
    platforms: ["windows"],
    tagline: "測試",
    summary: "測試。測試。",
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
