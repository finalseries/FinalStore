import { lookup } from "node:dns/promises";
import { Agent, request } from "node:https";
import { BlockList, isIP } from "node:net";
import { z } from "zod";
import type { App } from "../lib/catalog/types";
import { youtubeId } from "../lib/media";
import type { Curated } from "./catalog";
import { read } from "./catalog-files";

type Failures = Record<string, string[]>;
type Links = Pick<Curated, "screenshots" | "video" | "demo">;

export function readFailures(): Failures {
  try {
    return z
      .record(z.string(), z.array(z.iso.date()))
      .parse(read("data/media-failures.json", {}));
  } catch (error) {
    console.warn("Could not read media failures", error);
    return {};
  }
}

export function hideFailedMedia(apps: App[], failures: Failures) {
  const hidden = new Set<string>();
  for (const [url, days] of Object.entries(failures)) {
    if (new Set(days).size >= 3) {
      hidden.add(url);
      console.warn("Hidden media", url);
    }
  }
  for (const app of apps) {
    app.screenshots = app.screenshots.filter((url) => !hidden.has(url));
    if (app.video && hidden.has(app.video)) delete app.video;
    if (app.demo && hidden.has(app.demo)) delete app.demo;
  }
}

const blocked = new BlockList();
for (const [network, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const)
  blocked.addSubnet(network, bits);
// Accept only IPv6 global unicast, excluding Teredo and 6to4 tunnels.
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
blocked.addSubnet("2001::", 32, "ipv6");
blocked.addSubnet("2002::", 16, "ipv6");

function publicAddress(address: string) {
  if (isIP(address) === 4) return !blocked.check(address);
  return (
    isIP(address) === 6 &&
    globalV6.check(address, "ipv6") &&
    !blocked.check(address, "ipv6")
  );
}

interface Probe {
  original: string;
  url: URL;
  method: "HEAD" | "GET";
  redirects: number;
}
type FetchHeaders = (
  url: URL,
  options: {
    method: Probe["method"];
    headers: Record<string, string>;
    signal: AbortSignal;
    address: string;
  },
) => Promise<Pick<Response, "status" | "headers">>;

const agent = new Agent({ keepAlive: true, maxSockets: 4, timeout: 8000 });
const fetchHeaders: FetchHeaders = (url, { address, ...options }) =>
  new Promise((resolve, reject) => {
    // Pin the checked address while keeping the original hostname for TLS.
    const family = isIP(address);
    const req = request(
      url,
      {
        ...options,
        agent,
        family,
        lookup: (_host, _options, done) => done(null, address, family),
      },
      (res) => {
        const headers = new Headers();
        if (res.headers.location) headers.set("location", res.headers.location);
        if (res.headers["content-type"])
          headers.set("content-type", res.headers["content-type"]);
        resolve({ status: res.statusCode ?? 0, headers });
        // Some servers ignore Range. Never buffer the file.
        if (options.method === "GET") res.destroy();
        else res.resume();
      },
    );
    req.on("error", reject);
    req.end();
  });

interface Options {
  fetch?: FetchHeaders;
  resolve?: (host: string) => Promise<string>;
  budgetMs?: number;
  now?: Date;
}

async function probe(
  { url, method }: Probe,
  {
    fetch = fetchHeaders,
    resolve = async (host) => (await lookup(host)).address,
  }: Options,
  signal: AbortSignal,
) {
  if (url.protocol !== "https:" || url.username || url.password) return;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (/(^|\.)localhost\.?$/.test(host)) return;
  const address = isIP(host) ? host : await resolve(host);
  if (signal.aborted || !publicAddress(address)) return;
  return fetch(url, {
    method,
    address,
    signal,
    headers: method === "GET" ? { Range: "bytes=0-1023" } : {},
  });
}

export async function checkMedia(
  entries: Links[],
  failures: Failures,
  options: Options = {},
) {
  const deadline = Date.now() + (options.budgetMs ?? 180_000);
  const today = (options.now ?? new Date()).toISOString().slice(0, 10);
  const images = new Set(entries.flatMap((entry) => entry.screenshots ?? []));
  const links = new Set(images);
  for (const { video, demo } of entries) {
    if (video) links.add(video);
    if (demo) links.add(demo);
  }
  const pending: Probe[] = [];
  for (const original of links) {
    const target = youtubeId(original)
      ? "https://www.youtube.com/oembed?format=json&url=" +
        encodeURIComponent(original)
      : original;
    if (URL.canParse(target))
      pending.push({
        original,
        url: new URL(target),
        method: "HEAD",
        redirects: 0,
      });
  }

  // Vary the starting point so a slow run doesn't always skip the same links.
  const start = Math.floor(Math.random() * pending.length);
  pending.push(...pending.splice(0, start));

  async function run(job: Probe) {
    const { original, url, method, redirects } = job;
    const controller = new AbortController();
    const timeout = Math.min(8000, deadline - Date.now());
    let timer: NodeJS.Timeout | undefined;
    try {
      const response = await Promise.race([
        probe(job, options, controller.signal),
        new Promise<undefined>((resolve) => {
          timer = setTimeout(() => {
            controller.abort();
            resolve(undefined);
          }, timeout);
        }),
      ]);
      if (!response || Date.now() >= deadline) return;
      const { status, headers } = response;
      const location = headers.get("location");
      if (
        [301, 302, 303, 307, 308].includes(status) &&
        location &&
        redirects < 5
      ) {
        pending.unshift({
          ...job,
          url: new URL(location, url),
          redirects: redirects + 1,
        });
        return;
      }
      const ok = status >= 200 && status < 300;
      const missing =
        status === 404 ||
        status === 410 ||
        (ok &&
          images.has(original) &&
          /^text\/html\b/i.test(headers.get("content-type") ?? ""));
      // Confirm apparent failures with GET. HEAD can be unsupported or misrouted.
      if (method === "HEAD" && (missing || status === 405)) {
        pending.unshift({ ...job, method: "GET" });
      } else if (missing) {
        const days = new Set(failures[original]);
        days.add(today);
        failures[original] = [...days].slice(-3);
      } else if (ok) {
        delete failures[original];
      }
    } catch {
      // DNS, TLS, timeout and invalid redirect errors say nothing about availability.
    } finally {
      clearTimeout(timer);
    }
  }

  // Schedule each redirect separately so even a shared CDN stays under the cap.
  const active = new Set<Promise<void>>();
  const hosts = new Map<string, number>();
  const count = (url: URL) => hosts.get(url.hostname) ?? 0;
  while ((pending.length || active.size) && Date.now() < deadline) {
    const index = pending.findIndex(({ url }) => count(url) < 4);
    if (index < 0 || active.size >= 8) {
      await Promise.race(active);
      continue;
    }
    const [job] = pending.splice(index, 1);
    hosts.set(job.url.hostname, count(job.url) + 1);
    const task = run(job).finally(() => {
      hosts.set(job.url.hostname, count(job.url) - 1);
      active.delete(task);
    });
    active.add(task);
  }
  await Promise.all(active);
}
