import type { CatalogData } from "../lib/catalog/types";
import { setMedia, type Aliases } from "./catalog";
import { read, writeCatalog } from "./catalog-files";
import { readCurated } from "./curated";
import { hideFailedMedia, readFailures } from "./media";

const catalog = read<CatalogData | null>("data/catalog.json", null);
if (!catalog) throw Error("Missing data/catalog.json");
const aliases = read<Aliases>("data/aliases.json", {});
const apps = new Map(catalog.apps.map((app) => [app.id, app]));
for (const entry of readCurated()) {
  const key = entry.repo.toLowerCase();
  const app = apps.get(aliases[key] ?? key);
  if (app) setMedia(app, entry);
}
hideFailedMedia(catalog.apps, readFailures());
writeCatalog(catalog);
