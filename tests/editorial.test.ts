import { test } from "node:test";
import assert from "node:assert/strict";
import { readCurated } from "../scripts/curated";
const curated = readCurated();

test("English summaries identify the app in the first sentence", () => {
  const normalize = (s: string) => s.toLowerCase().replace(/[\s!-]/g, "");
  for (const { repo, name, nameEn, summaryEn } of curated) {
    assert.doesNotMatch(summaryEn, /\p{Script=Han}/u, repo);
    assert.ok(summaryEn.length >= 110 && summaryEn.length <= 360, repo);
    const first = summaryEn.split(/[.!?](?=\s|$)/, 1)[0];
    const expected = nameEn ?? name;
    assert.ok(normalize(first).includes(normalize(expected)), repo + " " + first);
  }
});

test("English taglines are short, distinct lines without final punctuation", () => {
  const seen = new Map<string, string>();
  for (const { repo, taglineEn } of curated) {
    assert.doesNotMatch(taglineEn, /[\p{Script=Han}\r\n]|\p{P}$/u, repo);
    assert.ok(taglineEn.length >= 12 && taglineEn.length <= 70, repo);
    const key = taglineEn.toLowerCase();
    assert.ok(!seen.has(key), repo + " repeats " + seen.get(key));
    seen.set(key, repo);
  }
});

test("each summary identifies the app in its first sentence", () => {
  for (const { repo, name, summary } of curated) {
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
  for (const { repo, summary } of curated) {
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
