import test from "node:test";
import assert from "node:assert/strict";
import { safeAccountRedirect } from "../lib/safeRedirect";

test("allows the dashboard and a UUID-owned report destination", () => {
  assert.equal(safeAccountRedirect("/dashboard"), "/dashboard");
  assert.equal(
    safeAccountRedirect("/reports/123e4567-e89b-42d3-a456-426614174000"),
    "/reports/123e4567-e89b-42d3-a456-426614174000"
  );
});

test("rejects external, malformed, and unrecognized post-auth destinations", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "/reports/not-a-uuid",
    "/reports/123e4567-e89b-42d3-a456-426614174000?next=https://evil.example",
    "/login",
    "/dashboard/../login",
    null,
    undefined,
  ]) {
    assert.equal(safeAccountRedirect(value), "/dashboard");
  }
});
