import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type { Catalog } from "../lib/catalog/types";
import {
  buildCatalog,
  curatedSchema,
  productsSchema,
  type History,
  type Aliases,
} from "./catalog";
import { fetchFacts } from "./github";
import { fetchSources } from "./sources";

function read<T>(file: string, fallback: T): T {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
}
function write(file: string, data: unknown) {
  const tmp = file + "." + process.pid + ".tmp";
  try {
    writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

async function main() {
  if (!process.env.GITHUB_TOKEN) throw Error("Set GITHUB_TOKEN before ingest");
  const curated = curatedSchema.parse(read("data/curated.json", null));
  const products = productsSchema.parse(read("data/products.json", null));
  const previous = read<Catalog | undefined>("data/catalog.json", undefined);
  const aliases = read<Aliases>("data/aliases.json", {});
  const history = read<History>("data/stars.json", {});
  const [sources, facts] = await Promise.all([
    fetchSources(),
    fetchFacts([...new Set(curated.map((c) => c.repo))]),
  ]);
  const result = buildCatalog({
    curated,
    products,
    previous,
    aliases,
    history,
    sources,
    facts,
    now: new Date().toISOString(),
  });
  write("data/stars.json", result.history);
  write("data/aliases.json", result.aliases);
  write("data/catalog.json", result.catalog);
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
