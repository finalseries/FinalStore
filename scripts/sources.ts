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
  const response = await fetch(url, {
    headers: { "User-Agent": "open-software-catalog" },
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

async function helloList() {
  const response = await download(
    "https://api.github.com/repos/" + hello + "/contents/content",
  );
  const entries: { name: string }[] = await response.json();
  const issues = entries
    .map((e) => Number(e.name.match(/^HelloGitHub(\d+)\.md$/)?.[1]))
    .filter(Boolean)
    .sort((a, b) => b - a)
    .slice(0, 12);
  if (issues.length !== 12) throw Error("Missing HelloGitHub issues");
  const map = new Map<string, SourceMention[]>();
  for (const issue of issues) {
    const path = "/master/content/HelloGitHub" + issue + ".md";
    const ids = parseHello(
      await (
        await download("https://raw.githubusercontent.com/" + hello + path)
      ).text(),
    );
    if (!ids.length) throw Error("Cannot parse issue " + issue);
    for (const id of ids) {
      const list = map.get(id) ?? [];
      list.push({
        source: "hellogithub",
        label: "HelloGitHub 第 " + issue + " 期",
        url: "https://github.com/" + hello + "/blob" + path,
      });
      map.set(id, list);
    }
  }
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
];

export async function fetchSources() {
  const sources: Sources = new Map();
  const results = await Promise.allSettled([
    awesomeList(),
    helloList(),
    openList(),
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
    if (source === "openalternative") return map.get(normalized(name)) ?? [];
    return ids.flatMap((id) => map.get(id) ?? []);
  });
  return uniqueMentions(found);
}

export function uniqueMentions(list: SourceMention[]) {
  return [...new Map(list.map((s) => [s.url, s])).values()];
}
