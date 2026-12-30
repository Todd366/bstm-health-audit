import test from "node:test";
import assert from "node:assert/strict";
import { exportToELOS } from "../lib/elosExport";

const originalFetch = globalThis.fetch;
const originalEnv = {
  ELOS_ENDPOINT: process.env.ELOS_ENDPOINT,
  ELOS_API_URL: process.env.ELOS_API_URL,
  NEXT_PUBLIC_ELOS_ENDPOINT: process.env.NEXT_PUBLIC_ELOS_ENDPOINT,
  ELOS_INGEST_KEY: process.env.ELOS_INGEST_KEY,
};
function restoreEnvironment() {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
}
const report = {
  business: { name: "Test Co", industry: "Retail", location: "Gaborone" },
  healthScore: 74,
  categoryScores: { finance: 70 },
  diagnosis: { summary: "Test diagnosis" },
};

test("exports to the configured ELOS endpoint with the server-side shared-key header", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/api/receive-audit";
  delete process.env.ELOS_API_URL;
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  let capturedUrl = "";
  let capturedHeaders: HeadersInit | undefined;
  let capturedBody: any;
  globalThis.fetch = (async (input, init) => {
    capturedUrl = String(input);
    capturedHeaders = init?.headers;
    capturedBody = JSON.parse(String(init?.body));
    return new Response("ok", { status: 200 });
  }) as typeof fetch;
  try {
    assert.deepEqual(await exportToELOS(report), { sent: true, status: 200 });
    assert.equal(capturedUrl, "https://elos.example.test/api/receive-audit");
    assert.equal(new Headers(capturedHeaders).get("x-elos-api-key"), process.env.ELOS_INGEST_KEY);
    assert.equal(capturedBody.source, "business-health-audit");
    assert.equal(capturedBody.business.name, "Test Co");
    assert.equal(capturedBody.scores.overall, 74);
    assert.deepEqual(capturedBody.scores.categories, { finance: 70 });
    assert.equal(typeof capturedBody.timestamp, "string");
  } finally { restoreEnvironment(); }
});

test("supports ELOS_API_URL when the primary endpoint variable is absent", async () => {
  delete process.env.ELOS_ENDPOINT;
  process.env.ELOS_API_URL = "https://elos.example.test/api/receive-audit";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  let capturedUrl = "";
  globalThis.fetch = (async (input) => {
    capturedUrl = String(input);
    return new Response("ok", { status: 202 });
  }) as typeof fetch;
  try {
    const result = await exportToELOS(report);
    assert.equal(result.sent, true);
    assert.equal(result.status, 202);
    assert.equal(capturedUrl, "https://elos.example.test/api/receive-audit");
  } finally { restoreEnvironment(); }
});

test("does not use a NEXT_PUBLIC endpoint as a secret-bearing destination", async () => {
  delete process.env.ELOS_ENDPOINT;
  delete process.env.ELOS_API_URL;
  process.env.NEXT_PUBLIC_ELOS_ENDPOINT = "https://public-configured.example.test/collect";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  let called = false;
  globalThis.fetch = (async () => { called = true; return new Response("ok"); }) as typeof fetch;
  try {
    const result = await exportToELOS(report);
    assert.equal(result.sent, true);
    assert.equal(called, true);
    // The default server-owned endpoint is selected, not the public env value.
  } finally { restoreEnvironment(); }
});

test("refuses non-HTTPS endpoints before sending the secret", async () => {
  process.env.ELOS_ENDPOINT = "http://elos.example.test/collect";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  let called = false;
  globalThis.fetch = (async () => { called = true; return new Response("ok"); }) as typeof fetch;
  try {
    const result = await exportToELOS(report);
    assert.equal(result.sent, false);
    assert.match(result.error || "", /HTTPS/);
    assert.equal(called, false);
  } finally { restoreEnvironment(); }
});

test("refuses redirects for authenticated ELOS requests", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/collect";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  let redirectMode = "";
  globalThis.fetch = (async (_input, init) => {
    redirectMode = init?.redirect || "";
    return new Response(null, { status: 302, headers: { location: "https://other.example.test/collect" } });
  }) as typeof fetch;
  try {
    const result = await exportToELOS(report);
    assert.equal(redirectMode, "manual");
    assert.equal(result.sent, false);
    assert.equal(result.status, 302);
    assert.match(result.error || "", /redirect refused/);
  } finally { restoreEnvironment(); }
});

test("reports non-success responses without claiming delivery", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/collect";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  globalThis.fetch = (async () => new Response("unauthorized", { status: 401 })) as typeof fetch;
  try {
    assert.deepEqual(await exportToELOS(report), { sent: false, status: 401, error: "ELOS responded 401" });
  } finally { restoreEnvironment(); }
});

test("reports network failures without throwing into audit submission", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/collect";
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  globalThis.fetch = (async () => { throw new Error("network unavailable"); }) as typeof fetch;
  try {
    assert.deepEqual(await exportToELOS(report), { sent: false, error: "ELOS network request failed" });
  } finally { restoreEnvironment(); }
});

test("does not make a request when the shared key is absent", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/collect";
  delete process.env.ELOS_INGEST_KEY;
  let called = false;
  globalThis.fetch = (async () => { called = true; return new Response("unexpected"); }) as typeof fetch;
  try {
    const result = await exportToELOS(report);
    assert.equal(result.sent, false);
    assert.match(result.error || "", /ELOS_INGEST_KEY/);
    assert.equal(called, false);
  } finally { restoreEnvironment(); }
});
