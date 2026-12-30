import test from "node:test";
import assert from "node:assert/strict";
import { isValidReportId } from "../lib/reportId";

test("accepts valid UUID report IDs", () => {
  assert.equal(isValidReportId("123e4567-e89b-42d3-a456-426614174000"), true);
});

test("rejects malformed report IDs and non-string values", () => {
  for (const value of [
    "",
    "not-a-uuid",
    "123e4567-e89b-42d3-a456-426614174000/../../other",
    "123e4567-e89b-42d3-a456-42661417400z",
    null,
    undefined,
    123,
  ]) assert.equal(isValidReportId(value), false);
});
