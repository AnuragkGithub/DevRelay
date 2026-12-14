import test from "node:test";
import assert from "node:assert/strict";
import { chunkText, rankChunks } from "../src/lib/retrieval.js";

test("chunkText preserves source metadata and overlaps long text", () => {
  const text = "abcdefghij".repeat(120);
  const chunks = chunkText(text, "handbook.txt", 100, 20);

  assert.ok(chunks.length > 1);
  assert.equal(chunks[0].source, "handbook.txt");
  assert.equal(chunks[0].chunkId, 0);
  assert.ok(chunks[0].text.length <= 101);
  assert.equal(chunks[0].text.slice(-20), chunks[1].text.slice(0, 20));
});

test("rankChunks returns the closest passages in descending order", () => {
  const chunks = [
    { source: "a.txt", text: "first", chunkId: 0 },
    { source: "b.txt", text: "second", chunkId: 0 },
    { source: "c.txt", text: "third", chunkId: 0 },
  ];
  const ranked = rankChunks(chunks, [[1, 0], [0, 1], [0.8, 0.2]], [1, 0], 2);

  assert.deepEqual(ranked.map((item) => item.source), ["a.txt", "c.txt"]);
  assert.deepEqual(ranked.map((item) => item.score), [1, 0.8]);
});