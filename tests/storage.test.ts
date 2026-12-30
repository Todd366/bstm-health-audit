import test from "node:test";
import assert from "node:assert/strict";
import { markElosStatus, saveReport } from "../lib/storage";

function updateClient() {
  const calls: any = { table: "", values: null, id: "" };
  const client = {
    from(table: string) {
      calls.table = table;
      return {
        update(values: unknown) {
          calls.values = values;
          return {
            async eq(column: string, value: string) {
              assert.equal(column, "id");
              calls.id = value;
              return { error: null };
            },
          };
        },
      };
    },
  };
  return { client, calls };
}

test("records a successful ELOS delivery without an error", async () => {
  const { client, calls } = updateClient();
  await markElosStatus(client as any, "report-1", "sent");
  assert.equal(calls.table, "audit_reports");
  assert.deepEqual(calls.values, { elos_status: "sent", elos_error: null });
  assert.equal(calls.id, "report-1");
});

test("records a failed ELOS delivery with a bounded error", async () => {
  const { client, calls } = updateClient();
  await markElosStatus(client as any, "report-2", "failed", "x".repeat(400));
  assert.equal(calls.values.elos_status, "failed");
  assert.equal(calls.values.elos_error.length, 300);
});

test("records an intentionally skipped ELOS delivery separately from failure", async () => {
  const { client, calls } = updateClient();
  await markElosStatus(client as any, "report-3", "skipped");
  assert.deepEqual(calls.values, { elos_status: "skipped", elos_error: null });
});

test("saves account reports with the authenticated owner and answer payload", async () => {
  const calls: any = { table: "", values: null, selected: "", single: false };
  const client = {
    from(table: string) {
      calls.table = table;
      return {
        insert(values: unknown) {
          calls.values = values;
          return {
            select(columns: string) {
              calls.selected = columns;
              return {
                async single() {
                  calls.single = true;
                  return { data: { id: "saved-report-id" }, error: null };
                },
              };
            },
          };
        },
      };
    },
  };
  const report = {
    business: { name: "Test business" },
    healthScore: 71,
    categoryScores: { Operations: 71 },
    diagnosis: { strengths: [], weaknesses: [] },
  };
  const answers = { q1: 100 };
  const id = await saveReport(client as any, "owner-id", report, answers);
  assert.equal(id, "saved-report-id");
  assert.equal(calls.table, "audit_reports");
  assert.equal(calls.values.user_id, "owner-id");
  assert.deepEqual(calls.values.answers, answers);
  assert.equal(calls.selected, "id");
  assert.equal(calls.single, true);
});
