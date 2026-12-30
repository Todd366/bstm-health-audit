import test from "node:test";
import assert from "node:assert/strict";
import { BodyTooLargeError, readLimitedBody } from "../lib/readLimitedBody";

function streamOf(...chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  });
}

test("reads a request body within the byte limit", async () => {
  const encoder = new TextEncoder();
  const result = await readLimitedBody(streamOf(encoder.encode('{"ok":'), encoder.encode("true}")), 20);
  assert.equal(result, '{"ok":true}');
});

test("accepts a body exactly at the byte limit", async () => {
  const bytes = new TextEncoder().encode("12345");
  assert.equal(await readLimitedBody(streamOf(bytes), 5), "12345");
});

test("rejects an oversized body while streaming", async () => {
  const encoder = new TextEncoder();
  await assert.rejects(
    () => readLimitedBody(streamOf(encoder.encode("1234"), encoder.encode("5678")), 5),
    BodyTooLargeError
  );
});

test("rejects invalid UTF-8 instead of silently replacing bytes", async () => {
  await assert.rejects(
    () => readLimitedBody(streamOf(new Uint8Array([0xc3, 0x28])), 10),
    TypeError
  );
});

test("rejects invalid byte limits", async () => {
  await assert.rejects(() => readLimitedBody(streamOf(), -1), RangeError);
  assert.equal(await readLimitedBody(null, 10), "");
});
