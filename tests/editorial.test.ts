import { test } from "node:test";
import assert from "node:assert/strict";
import curated from "../data/curated.json";
import { curatedSchema } from "../scripts/catalog";

test("each summary identifies the app in its first sentence", () => {
  for (const { repo, name, summary } of curatedSchema.parse(curated)) {
    assert.ok(summary.split(/[。！？]/, 1)[0].includes(name), repo);
  }
});

function pairs(sentence: string) {
  const chars = sentence.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return new Set([...chars.slice(1)].map((c, i) => chars[i] + c));
}
test("summaries use two to four original sentences without near-duplicates", () => {
  const seen = new Map<
    string,
    { repo: string; text: string; grams: Set<string> }[]
  >();
  const matches: string[] = [];
  for (const { repo, summary } of curatedSchema.parse(curated)) {
    const sentences = summary.split(/[。！？]/).filter(Boolean);
    assert.ok(sentences.length >= 2 && sentences.length <= 4, repo);
    for (const text of sentences) {
      const grams = pairs(text);
      const candidates = new Set([...grams].flatMap((g) => seen.get(g) ?? []));
      for (const other of candidates) {
        if (other.repo === repo) continue;
        const overlap = [...grams].filter((g) => other.grams.has(g)).length;
        if ((2 * overlap) / (grams.size + other.grams.size) >= 0.73)
          matches.push(
            repo + " " + text + " / " + other.repo + " " + other.text,
          );
      }
      const sentence = { repo, text, grams };
      for (const g of grams) {
        const rows = seen.get(g) ?? [];
        rows.push(sentence);
        seen.set(g, rows);
      }
    }
  }
  assert.deepEqual(matches, []);
});
