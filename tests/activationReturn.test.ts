import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { cleanRef, signReturn, buildReturnBody, returnToActivation } from "../lib/activationReturn";

const REF = "123e4567-e89b-42d3-a456-426614174000";
const report = {
  business: { name: "Kopano Hardware" },
  healthScore: 64,
  categoryScores: { Finance: 50 },
  diagnosis: { strengths: [], weaknesses: ["Finance"] },
  generatedAt: "2026-11-28T06:00:00.000Z",
};

test("only well-formed references are accepted", () => {
  assert.equal(cleanRef(REF.toUpperCase()), REF);
  for (const bad of [undefined, null, 5, "", "abc", REF + "x", `${REF}; drop`, "../etc/passwd"]) assert.equal(cleanRef(bad), null);
});

test("signature is HMAC-SHA256 of timestamp.body and changes with any input", () => {
  const body = buildReturnBody(REF, report, { dp1: 100 });
  const sig = signReturn("1700000000", body, "k");
  assert.equal(sig, createHmac("sha256", "k").update("1700000000." + body).digest("hex"));
  assert.notEqual(sig, signReturn("1700000001", body, "k"));
  assert.notEqual(sig, signReturn("1700000000", body + " ", "k"));
  assert.notEqual(sig, signReturn("1700000000", body, "k2"));
});

test("return body carries reference, score, rating and answers", () => {
  const o = JSON.parse(buildReturnBody(REF, report, { dp1: 100 }));
  assert.equal(o.ref, REF);
  assert.equal(o.scores.overall, 64);
  assert.equal(o.rating, "Developing");
  assert.deepEqual(o.answers, { dp1: 100 });
});

test("without a configured key nothing is sent", async () => {
  const saved = process.env.AUDIT_RETURN_KEY;
  delete process.env.AUDIT_RETURN_KEY;
  const r = await returnToActivation(REF, report, {});
  assert.equal(r.sent, false);
  assert.match(r.error || "", /not configured/);
  if (saved) process.env.AUDIT_RETURN_KEY = saved;
});

test("sends a signed POST to Activation", async () => {
  const savedKey = process.env.AUDIT_RETURN_KEY;
  const savedUrl = process.env.ACTIVATION_URL;
  process.env.AUDIT_RETURN_KEY = "test-secret";
  process.env.ACTIVATION_URL = "https://activation.test";
  const real = globalThis.fetch;
  let seen: any;
  globalThis.fetch = (async (url: string | URL, init: any) => {
    seen = { url: String(url), init };
    return new Response("ok", { status: 200 });
  }) as any;
  try {
    const result = await returnToActivation(REF, report, {});
    assert.equal(result.sent, true);
    assert.equal(seen.url, "https://activation.test/webhooks/health-audit");
    assert.equal(seen.init.redirect, "manual");
    const h = seen.init.headers;
    assert.equal(h["x-bstm-signature"], signReturn(h["x-bstm-timestamp"], seen.init.body, "test-secret"));
  } finally {
    globalThis.fetch = real;
    if (savedKey === undefined) delete process.env.AUDIT_RETURN_KEY; else process.env.AUDIT_RETURN_KEY = savedKey;
    if (savedUrl === undefined) delete process.env.ACTIVATION_URL; else process.env.ACTIVATION_URL = savedUrl;
  }
});

test("refuses HTTP Activation endpoints before sending the signing secret", async () => {
  const savedKey = process.env.AUDIT_RETURN_KEY;
  const savedUrl = process.env.ACTIVATION_URL;
  process.env.AUDIT_RETURN_KEY = "test-secret";
  process.env.ACTIVATION_URL = "http://activation.test";
  const real = globalThis.fetch;
  let called = false;
  globalThis.fetch = (async () => { called = true; return new Response("ok"); }) as typeof fetch;
  try {
    const result = await returnToActivation(REF, report, {});
    assert.equal(result.sent, false);
    assert.match(result.error || "", /HTTPS/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = real;
    if (savedKey === undefined) delete process.env.AUDIT_RETURN_KEY; else process.env.AUDIT_RETURN_KEY = savedKey;
    if (savedUrl === undefined) delete process.env.ACTIVATION_URL; else process.env.ACTIVATION_URL = savedUrl;
  }
});

test("refuses redirects so the signed request is not forwarded", async () => {
  const savedKey = process.env.AUDIT_RETURN_KEY;
  const savedUrl = process.env.ACTIVATION_URL;
  process.env.AUDIT_RETURN_KEY = "test-secret";
  process.env.ACTIVATION_URL = "https://activation.test";
  const real = globalThis.fetch;
  let redirectMode = "";
  globalThis.fetch = (async (_url: any, init: any) => {
    redirectMode = init.redirect;
    return new Response(null, { status: 307, headers: { location: "https://other.test/collect" } });
  }) as typeof fetch;
  try {
    const result = await returnToActivation(REF, report, {});
    assert.equal(redirectMode, "manual");
    assert.equal(result.sent, false);
    assert.match(result.error || "", /redirect refused/);
  } finally {
    globalThis.fetch = real;
    if (savedKey === undefined) delete process.env.AUDIT_RETURN_KEY; else process.env.AUDIT_RETURN_KEY = savedKey;
    if (savedUrl === undefined) delete process.env.ACTIVATION_URL; else process.env.ACTIVATION_URL = savedUrl;
  }
});
