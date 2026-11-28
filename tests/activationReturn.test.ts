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

test("without a configured key nothing is sent and the reason is reported", async () => {
  const saved = process.env.AUDIT_RETURN_KEY;
  delete process.env.AUDIT_RETURN_KEY;
  const r = await returnToActivation(REF, report, {});
  assert.equal(r.sent, false);
  assert.match(r.error || "", /not configured/);
  if (saved) process.env.AUDIT_RETURN_KEY = saved;
});

test("sends a signed POST to Activation and reports refusal honestly", async () => {
  process.env.AUDIT_RETURN_KEY = "k";
  process.env.ACTIVATION_URL = "https://activation.test";
  const real = globalThis.fetch;
  let seen: any;
  globalThis.fetch = (async (url: string, init: any) => {
    seen = { url, init };
    return { ok: seen.init.body.includes("force-refuse") ? false : true, status: 403 } as any;
  }) as any;
  try {
    const ok = await returnToActivation(REF, report, {});
    assert.equal(ok.sent, true);
    assert.equal(seen.url, "https://activation.test/webhooks/health-audit");
    const h = seen.init.headers;
    assert.equal(h["x-bstm-signature"], signReturn(h["x-bstm-timestamp"], seen.init.body, "k"));
    const no = await returnToActivation(REF, { ...report, business: { name: "force-refuse" } }, {});
    assert.deepEqual(no, { sent: false, error: "Activation responded 403" });
  } finally {
    globalThis.fetch = real;
  }
});
