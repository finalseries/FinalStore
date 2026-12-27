import { readFileSync } from "node:fs";
import { CATEGORY_IDS } from "../lib/catalog/types";
import { curatedSchema } from "./catalog";

export function readCurated() {
  return CATEGORY_IDS.flatMap((category) => {
    const file = "data/curated/" + category + ".json";
    const entries = curatedSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    for (const entry of entries) {
      if (entry.category !== category)
        throw Error("Wrong category in " + file + ": " + entry.repo);
    }
    return entries;
  });
}
