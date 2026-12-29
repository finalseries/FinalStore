import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { getAllApps } from "../lib/catalog";
import { checkMedia, hideFailedMedia } from "../scripts/media";

const resolve = async () => "93.184.216.34";
const now = new Date("2026-12-01T23:00:00Z");
const image = "https://app.test/main.png";
const video = "https://www.youtube.com/watch?v=ab_CDef-123";
const demo = "https://demo.test/";
const entry = { screenshots: [image], video, demo };

test("three separate UTC days hide links, then one success restores them", async () => {
  const failures: Record<string, string[]> = {};
  const visible = () => {
    const app = { ...getAllApps("en")[0], ...entry };
    hideFailedMedia([app], failures);
    return app;
  };
  const calls: string[] = [];
  for (const day of [1, 1, 3, 5]) {
    await checkMedia([entry, entry], failures, {
      resolve,
      now: new Date("2026-12-0" + day + "T00:30:00+01:00"),
      fetch: async (url, { method, headers }) => {
        calls.push(method + " " + url.href + " " + (headers.Range ?? ""));
        if (url.href === image)
          return new Response(null, {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        return new Response(null, { status: url.href === demo ? 410 : 404 });
      },
    });
    if (day < 5) assert.equal(visible().video, video);
  }
  assert.equal(calls.length, 24);
  const oembed =
    "https://www.youtube.com/oembed?format=json&url=" +
    encodeURIComponent(video);
  assert.ok(calls.includes("HEAD " + oembed + " "));
  assert.ok(calls.includes("GET " + oembed + " bytes=0-1023"));
  for (const link of [demo, video, image])
    assert.deepEqual(failures[link], [
      "2026-11-30",
      "2026-12-02",
      "2026-12-04",
    ]);
  const hidden = visible();
  assert.deepEqual(hidden.screenshots, []);
  assert.ok(!("demo" in hidden || "video" in hidden));
  await checkMedia([entry], failures, {
    resolve,
    fetch: async (_url, { method }) =>
      new Response(null, { status: method === "HEAD" ? 405 : 206 }),
  });
  assert.deepEqual(failures, {});
  assert.deepEqual(visible().screenshots, [image]);
  assert.equal(visible().video, video);
  assert.equal(visible().demo, demo);
});

test("temporary failures, denied access, network errors and time limits leave state alone", async () => {
  const initial = { [image]: ["2026-11-29"] };
  const failures = structuredClone(initial);
  for (const status of [401, 403, 429, 500, 503, 0]) {
    await checkMedia([{ screenshots: [image] }], failures, {
      resolve,
      now,
      fetch: async () => {
        if (!status) throw Error("DNS unavailable");
        return new Response(null, {
          status,
          headers: { "Content-Type": "text/html" },
        });
      },
    });
    assert.deepEqual(failures, initial);
  }
  await checkMedia([entry], failures, {
    resolve,
    now,
    budgetMs: 10,
    fetch: () => new Promise(() => {}),
  });
  assert.deepEqual(failures, initial);
});

test("each hop uses HTTPS and a verified public address, including after DNS changes", async () => {
  const refused = [
    "http://app.test/",
    "https://127.1/",
    "https://[::1]/",
    "https://[::ffff:192.168.1.2]/",
    "https://[fe80::1]/",
    "https://[fc00::1]/",
    "https://169.254.169.254/",
    "https://localhost/",
    "https://internal.test/",
    "https://172.17.1.1/",
    "https://192.168.1.1/",
    "https://100.64.0.1/",
  ];
  const failures = { [demo]: ["2026-11-29"] };
  const calls: string[] = [];
  let lookups = 0;
  await checkMedia(
    [...refused.map((demo) => ({ demo })), { demo }, { video: image }],
    failures,
    {
      resolve: async (host) => {
        if (host === "internal.test") return "10.0.0.4";
        if (host === "demo.test" && ++lookups > 1) return "127.0.0.1";
        return resolve();
      },
      fetch: async (url, { address }) => {
        calls.push(url.href + " " + address);
        const location = url.href === demo ? "/next" : "https://internal.test/";
        return new Response(null, { status: 302, headers: { location } });
      },
    },
  );
  assert.deepEqual(calls.sort(), [
    image + " 93.184.216.34",
    demo + " 93.184.216.34",
  ]);
  assert.equal(lookups, 2);
  assert.deepEqual(failures, { [demo]: ["2026-11-29"] });
});

test("parallel probes also cap redirects to a shared host", async () => {
  const links = Array.from({ length: 24 }, (_, i) => ({
    demo: "https://host" + i + ".test/",
  }));
  let active = 0,
    cdn = 0,
    max = 0,
    maxCdn = 0,
    finished = 0;
  await checkMedia(
    links,
    {},
    {
      resolve,
      fetch: async (url) => {
        const redirected = url.hostname === "cdn.test";
        max = Math.max(max, ++active);
        if (redirected) maxCdn = Math.max(maxCdn, ++cdn);
        await delay(2);
        active--;
        if (redirected) {
          cdn--;
          finished++;
          return new Response(null);
        }
        return new Response(null, {
          status: 302,
          headers: { location: "https://cdn.test/" + url.hostname },
        });
      },
    },
  );
  assert.equal(finished, links.length);
  assert.equal(max, 8);
  assert.equal(maxCdn, 4);
});
