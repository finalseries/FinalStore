import { read, write, writeCatalog } from "./catalog-files";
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
import { checkMedia, hideFailedMedia, readFailures } from "./media";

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
  const failures = readFailures();
  try {
    await checkMedia(curated, failures);
    write("data/media-failures.json", failures);
  } catch (error) {
    console.warn("Could not finish media checks", error);
  }
  hideFailedMedia(result.catalog.apps, failures);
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
  writeCatalog(result.catalog);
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
