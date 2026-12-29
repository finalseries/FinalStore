import assert from "node:assert/strict";
import { test } from "node:test";
import { galleryItems, youtubeId } from "../lib/media";

test("the gallery shows the video second, or alone when there are no pictures", () => {
  const order = (shots: string[], video?: string) => galleryItems(shots, video).map(({ src }) => src);
  assert.deepEqual(order(["a", "b"], "v"), ["a", "v", "b"]);
  assert.deepEqual(order([], "v"), ["v"]);
  assert.deepEqual(order(["a", "b"]), ["a", "b"]);
  assert.deepEqual(order([]), []);
});

test("only full YouTube addresses open the YouTube player", () => {
  assert.equal(youtubeId("https://www.youtube.com/watch?v=aqz-KE-bpKQ"), "aqz-KE-bpKQ");
  assert.equal(youtubeId("https://example.com/watch?v=aqz-KE-bpKQ"), null);
  assert.equal(youtubeId("https://example.com/demo.mp4"), null);
});
