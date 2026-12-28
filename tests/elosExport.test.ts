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

test("exports the report to ELOS using the configured endpoint and shared-key header", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/api/receive-audit";
  delete process.env.ELOS_API_URL;
  delete process.env.NEXT_PUBLIC_ELOS_ENDPOINT;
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
    const result = await exportToELOS({
      business: { name: "Test Co", industry: "Retail", location: "Gaborone" },
      healthScore: 74,
      categoryScores: { finance: 70 },
      diagnosis: { summary: "Test diagnosis" },
    });

    assert.deepEqual(result, { sent: true, status: 200 });
    assert.equal(capturedUrl, "https://elos.example.test/api/receive-audit");
    assert.equal(new Headers(capturedHeaders).get("x-elos-api-key"), "test-only-secret-with-at-least-32-characters");
    assert.equal(capturedBody.source, "business-health-audit");
    assert.equal(capturedBody.business.name, "Test Co");
    assert.equal(capturedBody.scores.overall, 74);
    assert.deepEqual(capturedBody.scores.categories, { finance: 70 });
    assert.equal(typeof capturedBody.timestamp, "string");
  } finally {
    restoreEnvironment();
  }
});

test("supports ELOS_API_URL when the primary endpoint variable is absent", async () => {
  delete process.env.ELOS_ENDPOINT;
  process.env.ELOS_API_URL = "https://elos.example.test/api/receive-audit";
  delete process.env.NEXT_PUBLIC_ELOS_ENDPOINT;
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";

  let capturedUrl = "";
  globalThis.fetch = (async (input) => {
    capturedUrl = String(input);
    return new Response("ok", { status: 202 });
  }) as typeof fetch;

  try {
    const result = await exportToELOS({
      business: { name: "Test Co" },
      healthScore: 50,
      categoryScores: {},
      diagnosis: {},
    });

    assert.equal(result.sent, true);
    assert.equal(result.status, 202);
    assert.equal(capturedUrl, "https://elos.example.test/api/receive-audit");
  } finally {
    restoreEnvironment();
  }
});

test("reports non-success ELOS responses without claiming the export succeeded", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/api/receive-audit";
  delete process.env.ELOS_API_URL;
  delete process.env.NEXT_PUBLIC_ELOS_ENDPOINT;
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  globalThis.fetch = (async () => new Response("unauthorized", { status: 401 })) as typeof fetch;

  try {
    const result = await exportToELOS({
      business: { name: "Test Co" },
      healthScore: 50,
      categoryScores: {},
      diagnosis: {},
    });

    assert.equal(result.sent, false);
    assert.equal(result.status, 401);
    assert.equal(result.error, "ELOS responded 401");
  } finally {
    restoreEnvironment();
  }
});

test("reports network failures without throwing into the audit submission flow", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/api/receive-audit";
  delete process.env.ELOS_API_URL;
  delete process.env.NEXT_PUBLIC_ELOS_ENDPOINT;
  process.env.ELOS_INGEST_KEY = "test-only-secret-with-at-least-32-characters";
  globalThis.fetch = (async () => {
    throw new Error("network unavailable");
  }) as typeof fetch;

  try {
    const result = await exportToELOS({
      business: { name: "Test Co" },
      healthScore: 50,
      categoryScores: {},
      diagnosis: {},
    });

    assert.equal(result.sent, false);
    assert.equal(result.error, "network unavailable");
  } finally {
    restoreEnvironment();
  }
});

test("does not make an unauthenticated network request when the shared key is absent", async () => {
  process.env.ELOS_ENDPOINT = "https://elos.example.test/api/receive-audit";
  delete process.env.ELOS_API_URL;
  delete process.env.NEXT_PUBLIC_ELOS_ENDPOINT;
  delete process.env.ELOS_INGEST_KEY;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    return new Response("should not be called", { status: 200 });
  }) as typeof fetch;

  try {
    const result = await exportToELOS({
      business: { name: "Test Co" },
      healthScore: 50,
      categoryScores: {},
      diagnosis: {},
    });

    assert.equal(result.sent, false);
    assert.match(result.error || "", /ELOS_INGEST_KEY/);
    assert.equal(fetchCalled, false);
  } finally {
    restoreEnvironment();
  }
});
