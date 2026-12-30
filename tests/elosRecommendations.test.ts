import test from "node:test";
import assert from "node:assert/strict";
import { normalizeELOSRecommendations } from "../lib/elosRecommendations";

test("normalizes the current ELOS receiver response shape", () => {
  const result = normalizeELOSRecommendations({
    businessId: "kopano-hardware",
    archetype: "Liquidity",
    guardrailApplied: true,
    recommendations: [
      {
        priority: 1,
        department: 7,
        name: "Financial Management",
        reason: "Matched on: cash flow, records",
        impact: 4,
        estimatedDifficulty: "Medium",
        estimatedTimelineWeeks: 4,
      },
    ],
  });
  assert.deepEqual(result, {
    recommendations: [{
      priority: 1,
      department: 7,
      name: "Financial Management",
      reason: "Matched on: cash flow, records",
      impact: 4,
      estimatedDifficulty: "Medium",
      estimatedTimelineWeeks: 4,
    }],
    archetype: "Liquidity",
  });
});

test("retains the legacy Health Audit response shape and optional confidence", () => {
  const result = normalizeELOSRecommendations({
    recommendedDepartments: [{
      priority: 2,
      department: 3,
      name: "Operations",
      reason: "Legacy contract",
      impact: 5,
      estimatedDifficulty: "Low",
      estimatedTimelineWeeks: 2,
    }],
    confidence: 81,
    estimatedTimelineWeeks: 6,
  });
  assert.equal(result?.recommendations[0].name, "Operations");
  assert.equal(result?.confidence, 81);
  assert.equal(result?.estimatedTimelineWeeks, 6);
});

test("bounds and filters malformed recommendation data", () => {
  const result = normalizeELOSRecommendations({
    recommendations: [
      null,
      { department: 1, name: "  ", impact: 9 },
      { department: 2, name: "Valid", impact: 99, reason: "x".repeat(600), estimatedTimelineWeeks: -1 },
    ],
    confidence: 101,
  });
  assert.equal(result?.recommendations.length, 1);
  assert.equal(result?.recommendations[0].impact, 5);
  assert.equal(result?.recommendations[0].reason.length, 500);
  assert.equal(result?.recommendations[0].estimatedTimelineWeeks, undefined);
  assert.equal(result?.confidence, undefined);
});

test("rejects responses without either recommendation array", () => {
  assert.equal(normalizeELOSRecommendations(null), null);
  assert.equal(normalizeELOSRecommendations({}), null);
  assert.equal(normalizeELOSRecommendations({ recommendations: "not-an-array" }), null);
});
