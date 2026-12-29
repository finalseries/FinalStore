import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type { CatalogData } from "../lib/catalog/types";
import {
  buildCatalog,
  productsSchema,
  type History,
  type Aliases,
} from "./catalog";
import { fetchFacts } from "./github";
import { fetchSources, periodicals, type Archives } from "./sources";
import { readCurated } from "./curated";

function read<T>(file: string, fallback: T): T {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
}
function write(file: string, data: unknown, compact?: string) {
  const tmp = file + "." + process.pid + ".tmp";
  try {
    writeFileSync(tmp, (compact ?? JSON.stringify(data, null, 2)) + "\n");
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

async function main() {
  if (!process.env.GITHUB_TOKEN) throw Error("Set GITHUB_TOKEN before ingest");
  const curated = readCurated();
  const firstListed = read<Record<string, string>>(
    "data/first-listed.json",
    {},
  );
  const cache: Archives = {
    hellogithub: read("data/hellogithub.json", {}),
    ruanyifeng: read("data/ruanyifeng.json", {}),
  };
  const products = productsSchema.parse(read("data/products.json", null));
  const previous = read<CatalogData | undefined>("data/catalog.json", undefined);
  const aliases = read<Aliases>("data/aliases.json", {});
  const history = read<History>("data/stars.json", {});
  const [sources, facts] = await Promise.all([
    fetchSources(cache),
    fetchFacts([...new Set(curated.map((c) => c.repo))]),
  ]);
  const result = buildCatalog({
    curated,
    products,
    previous,
    aliases,
    firstListed,
    history,
    sources,
    facts,
    now: new Date().toISOString(),
  });
  write("data/stars.json", result.history);
  write("data/aliases.json", result.aliases);
  write("data/first-listed.json", result.firstListed);
  for (const source of periodicals) {
    if (sources.has(source))
      write(
        "data/" + source + ".json",
        cache[source],
        "{\n" +
          Object.entries(cache[source])
            .map(([n, ids]) => '  "' + n + '": ' + JSON.stringify(ids))
            .join(",\n") +
          "\n}",
      );
  }
  // Keep each record on a separate line without indenting thousands of assets.
  const lines = Object.entries(result.catalog).map(([key, value]) => {
    const json = Array.isArray(value)
      ? "[\n" + value.map((entry) => JSON.stringify(entry)).join(",\n") + "\n]"
      : JSON.stringify(value);
    return JSON.stringify(key) + ":" + json;
  });
  write("data/catalog.json", result.catalog, "{\n" + lines.join(",\n") + "\n}");
  console.log(
    "Apps",
    result.catalog.apps.length,
    "Products",
    result.catalog.products.length,
  );
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Ingest failed");
  process.exitCode = 1;
});
