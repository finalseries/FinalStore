import openNames from "../data/openalternative.json";
import { unzipSync } from "fflate";
import { parse } from "yaml";
import type { SourceId, SourceMention } from "../lib/catalog/types";
import { repoPattern } from "./github";

export type Sources = Map<SourceId, Map<string, SourceMention[]>>;
const hello = "521xueweihan/HelloGitHub";
const awesome = "awesome-selfhosted/awesome-selfhosted-data";
const open = "piotrkulpinski/openalternative";

function githubId(value: unknown) {
  if (typeof value !== "string") return null;
  const path = /^https:\/\/github\.com\/([^/?#]+\/[^/?#]+)/i
    .exec(value)?.[1]
    .replace(/\.git$/i, "");
  return path && repoPattern.test(path) ? path.toLowerCase() : null;
}

export function parseAwesome(text: string) {
  const row = parse(text, { schema: "failsafe", maxAliasCount: 0 });
  return githubId(row?.source_code_url);
}

export function parseHello(text: string) {
  const ids = new Set<string>();
  for (const match of text.matchAll(
    /https:\/\/hellogithub\.com\/periodical\/statistics\/click\?target=([^\s)&]+)/g,
  )) {
    try {
      const id = githubId(decodeURIComponent(match[1]));
      if (id) ids.add(id);
    } catch {
      /* Ignore malformed percent escapes. */
    }
  }
  return [...ids];
}

async function download(url: string) {
  const headers: Record<string, string> = {
    "User-Agent": "open-software-catalog",
  };
  if (
    new URL(url).origin === "https://api.github.com" &&
    process.env.GITHUB_TOKEN
  )
    headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const response = await fetch(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response;
}

async function awesomeList() {
  const response = await download(
    "https://codeload.github.com/" + awesome + "/zip/refs/heads/master",
  );
  let total = 0;
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
    filter: (entry) => {
      if (!/^[^/]+\/software\/[^/]+\.yml$/.test(entry.name)) return false;
      total += entry.originalSize;
      if (total > 32_000_000 || entry.originalSize > 1_000_000)
        throw Error("Unexpected archive size");
      return true;
    },
  });
  const map = new Map<string, SourceMention[]>();
  for (const [path, file] of Object.entries(files)) {
    const id = parseAwesome(new TextDecoder().decode(file));
    if (id)
      map.set(id, [
        {
          source: "awesome-selfhosted",
          label: "Awesome Selfhosted",
          url:
            "https://github.com/" +
            awesome +
            "/blob/master/software/" +
            encodeURIComponent(path.split("/").pop()!),
        },
      ]);
  }
  if (!map.size) throw Error("No software found");
  return map;
}

export function parseWeekly(text: string) {
  let projects = false;
  const ids = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (/^##?\s/.test(line)) {
      projects = /^##\s+(?:工具|软件|资源|工具与资源|资源与工具)(?:\s|$)/.test(
        line,
      );
      continue;
    }
    if (!projects) continue;
    const match =
      /^\s*\d+\s*[、.)．]\s*(?:\*\*)?\[([^\]]+)\]\((https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?)\)/i.exec(
        line,
      );
    if (!match || /投稿|推荐人|提交|读者|^@/.test(match[1])) continue;
    const id = githubId(match[2]);
    if (id && id !== "ruanyf/weekly") ids.add(id);
  }
  return [...ids];
}
export const periodicals = ["hellogithub", "ruanyifeng"] as const;
type Periodical = (typeof periodicals)[number];
export type IssueCache = Record<string, string[]>;
export type Archives = Record<Periodical, IssueCache>;
const routes = {
  hellogithub: {
    repo: hello,
    dir: "content",
    pattern: /^HelloGitHub(\d+)\.md$/,
    parse: parseHello,
  },
  ruanyifeng: {
    repo: "ruanyf/weekly",
    dir: "docs",
    pattern: /^issue-(\d+)\.md$/,
    parse: parseWeekly,
  },
};

export async function issues(
  source: Periodical,
  cache: IssueCache,
  load = async (url: string) => (await download(url)).text(),
) {
  const { repo, dir, pattern, parse } = routes[source];
  const index: { name: string }[] = JSON.parse(
    await load("https://api.github.com/repos/" + repo + "/contents/" + dir),
  );
  const entries = index
    .flatMap(({ name }) => {
      const n = Number(name.match(pattern)?.[1]);
      return n ? [{ name, n }] : [];
    })
    .sort((a, b) => b.n - a.n);
  if (
    !entries.length ||
    entries.some(({ n }, i) => n !== entries.length - i) ||
    Object.keys(cache).some((k) => Number(k) > entries.length)
  )
    throw Error("Incomplete issue index");
  const map = new Map<string, SourceMention[]>();
  const pending: IssueCache = {};
  for (const { n, name } of entries) {
    const path = "/master/" + dir + "/" + name;
    let ids = cache[n];
    if (!ids) {
      ids = parse(
        await load("https://raw.githubusercontent.com/" + repo + path),
      );
      pending[n] = ids;
    }
    if (!ids.length || !ids.every((id) => repoPattern.test(id)))
      throw Error("Invalid issue " + n);
    const mention = {
      source,
      label:
        source === "hellogithub"
          ? "HelloGitHub 第 " + n + " 期"
          : "阮一峰週刊第 " + n + " 期",
      url: "https://github.com/" + repo + "/blob" + path,
    };
    for (const id of ids) {
      const list = map.get(id) ?? [];
      list.push(mention);
      map.set(id, list);
    }
  }
  // A failed issue must not replace any part of this feed.
  Object.assign(cache, pending);
  return map;
}

const normalized = (name: string) => name.toLowerCase().replace(/[ ._-]/g, "");

export function parseOpen(text: string) {
  const map = new Map<string, SourceMention[]>();
  for (const [, name, url] of text.matchAll(
    /^- \[([^\]]+)\]\((https:\/\/openalternative\.co\/[a-z0-9-]+)\)/gm,
  )) {
    map.set(normalized(name), [
      { source: "openalternative", label: "OpenAlternative", url },
    ]);
  }
  return map;
}

async function openList() {
  const map = parseOpen(
    await (
      await download(
        "https://raw.githubusercontent.com/" + open + "/main/README.md",
      )
    ).text(),
  );
  if (!map.size) throw Error("No alternatives found");
  return map;
}

export const sourceIds: SourceId[] = [
  "awesome-selfhosted",
  "hellogithub",
  "openalternative",
  "ruanyifeng",
];

export async function fetchSources(cache: Archives) {
  const sources: Sources = new Map();
  const results = await Promise.allSettled([
    awesomeList(),
    issues("hellogithub", cache.hellogithub),
    openList(),
    issues("ruanyifeng", cache.ruanyifeng),
  ]);
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      sources.set(sourceIds[i], result.value);
      console.log(sourceIds[i], result.value.size);
    } else
      console.warn(
        sourceIds[i],
        "failed, keeping previous mentions",
        String(result.reason).slice(0, 150),
      );
  });
  return sources;
}

export function mentions(
  sources: Sources,
  ids: string[],
  name: string,
  previous: SourceMention[],
) {
  const found = sourceIds.flatMap((source) => {
    const map = sources.get(source);
    if (!map) return previous.filter((s) => s.source === source);
    if (source === "openalternative") {
      const aliases: Record<string, string | null> = openNames;
      const match = ids.find((id) => Object.hasOwn(aliases, id));
      const display = match ? aliases[match] : name;
      return display ? (map.get(normalized(display)) ?? []) : [];
    }
    return ids.flatMap((id) => map.get(id) ?? []);
  });
  return uniqueMentions(found);
}

export function uniqueMentions(list: SourceMention[]) {
  return [...new Map(list.map((s) => [s.url, s])).values()];
}
