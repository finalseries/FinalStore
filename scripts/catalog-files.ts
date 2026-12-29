import {
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import type { CatalogData } from "../lib/catalog/types";

export function read<T>(file: string, fallback: T): T {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
}

export function write(file: string, data: unknown, compact?: string) {
  const tmp = file + "." + process.pid + ".tmp";
  try {
    writeFileSync(tmp, (compact ?? JSON.stringify(data, null, 2)) + "\n");
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

export function writeCatalog(catalog: CatalogData) {
  // Keep each record on a separate line without indenting thousands of assets.
  const lines = Object.entries(catalog).map(([key, value]) => {
    const json = Array.isArray(value)
      ? "[\n" + value.map((entry) => JSON.stringify(entry)).join(",\n") + "\n]"
      : JSON.stringify(value);
    return JSON.stringify(key) + ":" + json;
  });
  write("data/catalog.json", catalog, "{\n" + lines.join(",\n") + "\n}");
}
