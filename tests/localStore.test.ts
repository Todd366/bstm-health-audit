import test from "node:test";
import assert from "node:assert/strict";
import { addHistory, clearHistory, deleteHistory, getHistory, getProfile, getSettings, saveProfile, saveSettings, clearAuditDraft, getAuditDraft, saveAuditDraft } from "../lib/localStore";

function installStorage() {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage } });
  return {
    values,
    restore() {
      if (previous) Object.defineProperty(globalThis, "window", previous);
      else delete (globalThis as any).window;
    },
  };
}

const sample = (name = "Test business") => ({
  business: { name, industry: "Retail", location: "Gaborone" },
  overall: 72,
  categories: { Finance: 72, Operations: 80 },
  diagnosis: { strengths: ["Operations"], weaknesses: ["Finance"] },
});

test("profile and settings retain their existing storage behaviour", () => {
  const env = installStorage();
  try {
    assert.deepEqual(getProfile(), { name: "", industry: "", location: "" });
    assert.equal(saveProfile({ name: " Test ", industry: " Retail ", location: " Gaborone " }), true);
    assert.deepEqual(getProfile(), { name: "Test", industry: "Retail", location: "Gaborone" });
    assert.deepEqual(getSettings(), { autoExportElos: false, saveHistory: true });
    assert.equal(saveSettings({ autoExportElos: false, saveHistory: true }), true);
    assert.deepEqual(getSettings(), { autoExportElos: false, saveHistory: true });
  } finally { env.restore(); }
});

test("resets the legacy implicit ELOS default while preserving local history settings", () => {
  const env = installStorage();
  try {
    env.values.set("bstm_audit_settings", JSON.stringify({ autoExportElos: true, saveHistory: false }));
    assert.deepEqual(getSettings(), { autoExportElos: false, saveHistory: false });
  } finally { env.restore(); }
});

test("preserves an explicitly versioned ELOS opt-in preference", () => {
  const env = installStorage();
  try {
    env.values.set("bstm_audit_settings", JSON.stringify({ version: 2, autoExportElos: true, saveHistory: true }));
    assert.deepEqual(getSettings(), { autoExportElos: true, saveHistory: true });
  } finally { env.restore(); }
});

test("history stores new audits and keeps newest first", () => {
  const env = installStorage();
  try {
    assert.equal(addHistory(sample()), true);
    assert.equal(addHistory(sample("Second business")), true);
    const history = getHistory();
    assert.equal(history.length, 2);
    assert.equal(history[0].business.name, "Second business");
    assert.equal(history[1].business.name, "Test business");
  } finally { env.restore(); }
});

test("history sanitises malformed entries and clamps scores", () => {
  const env = installStorage();
  try {
    env.values.set("bstm_audit_history", JSON.stringify([
      { id: "bad-date", createdAt: "not-a-date", business: { name: { unsafe: true } }, overall: 140, categories: { Finance: -10, Ops: 130 }, diagnosis: { strengths: ["ok", 2], weaknesses: [] } },
      null,
      { id: "valid", createdAt: "2026-01-01T00:00:00.000Z", business: [], overall: 40, categories: [], diagnosis: {} },
    ]));
    const history = getHistory();
    assert.equal(history.length, 2);
    assert.equal(history[0].id, "valid");
    assert.equal(history[1].overall, 100);
    assert.deepEqual(history[1].business, {});
    assert.deepEqual(history[1].categories, { Finance: 0, Ops: 100 });
    assert.deepEqual(history[1].diagnosis.strengths, ["ok"]);
  } finally { env.restore(); }
});

test("history preserves completed assessment answers and filters malformed values", () => {
  const env = installStorage();
  try {
    assert.equal(addHistory({ ...sample(), answers: { dp1: 100, mk1: 50, invalid: NaN, text: "100" as any } }), true);
    assert.deepEqual(getHistory()[0].answers, { dp1: 100, mk1: 50 });
    env.values.set("bstm_audit_history", JSON.stringify([
      { id: "legacy", createdAt: "2026-01-01T00:00:00.000Z", business: {}, overall: 50, categories: {}, diagnosis: {}, answers: { good: 30, bad: -1, high: 101 } }
    ]));
    assert.deepEqual(getHistory()[0].answers, { good: 30 });
  } finally { env.restore(); }
});

test("history is capped at 50 records", () => {
  const env = installStorage();
  try {
    for (let i = 0; i < 55; i++) addHistory(sample(`Business ${i}`));
    assert.equal(getHistory().length, 50);
  } finally { env.restore(); }
});

test("delete and clear only affect audit history", () => {
  const env = installStorage();
  try {
    addHistory(sample());
    const id = getHistory()[0].id;
    assert.equal(deleteHistory(id), true);
    assert.equal(getHistory().length, 0);
    saveProfile({ name: "Keep", industry: "Retail", location: "Palapye" });
    addHistory(sample());
    assert.equal(clearHistory(), true);
    assert.equal(getHistory().length, 0);
    assert.equal(getProfile().name, "Keep");
  } finally { env.restore(); }
});

test("history save reports storage quota or access failures", () => {
  const env = installStorage();
  try {
    const storage = (globalThis as any).window.localStorage;
    storage.setItem = () => { throw new Error("quota exceeded"); };
    assert.equal(addHistory(sample()), false);
    assert.equal(deleteHistory("existing-id"), false);
    assert.equal(saveSettings({ autoExportElos: false, saveHistory: false }), false);
    storage.removeItem = () => { throw new Error("storage unavailable"); };
    assert.equal(clearHistory(), false);
  } finally { env.restore(); }
});

test("corrupt history JSON degrades to an empty list", () => {
  const env = installStorage();
  try {
    env.values.set("bstm_audit_history", "{broken");
    assert.deepEqual(getHistory(), []);
  } finally { env.restore(); }
});


test("audit drafts survive reload and can be cleared independently", () => {
  const env = installStorage();
  try {
    assert.equal(saveAuditDraft({
      step: 3,
      business: { name: "Draft Co", industry: "Services", location: "Palapye" },
      answers: { q1: 20, q2: 80 },
    }), true);
    const draft = getAuditDraft();
    assert.equal(draft?.step, 3);
    assert.equal(draft?.business?.name, "Draft Co");
    assert.deepEqual(draft?.answers, { q1: 20, q2: 80 });
    clearAuditDraft();
    assert.equal(getAuditDraft(), null);
  } finally { env.restore(); }
});

test("audit draft reader rejects invalid structure and unsafe answer values", () => {
  const env = installStorage();
  try {
    env.values.set("bstm_audit_draft", JSON.stringify({
      step: 2,
      business: { name: "Draft", industry: "Retail", location: "Town" },
      answers: { good: 50, bad: Infinity, text: "100", negative: -1 },
      savedAt: "not-a-date",
    }));
    const draft = getAuditDraft();
    assert.deepEqual(draft?.answers, { good: 50 });
    assert.equal(draft?.savedAt, new Date(0).toISOString());
    env.values.set("bstm_audit_draft", JSON.stringify({ step: -1, answers: {} }));
    assert.equal(getAuditDraft(), null);
  } finally { env.restore(); }
});
