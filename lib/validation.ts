import type { CategoryBlock } from "./questions";

export type ValidationResult = { ok: boolean; error?: string };

export function validateAuditPayload(body: any, categories: CategoryBlock[]): ValidationResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid payload" };
  }

  const { business, answers } = body;

  if (!business || typeof business !== "object" || Array.isArray(business)) {
    return { ok: false, error: "Invalid business profile" };
  }

  const requiredBusinessFields = ["name", "industry", "location"] as const;
  for (const field of requiredBusinessFields) {
    if (typeof business[field] !== "string" || !business[field].trim()) {
      return { ok: false, error: `Business ${field} is required` };
    }
  }

  const bEntries = Object.entries(business);
  if (bEntries.length > 20) return { ok: false, error: "Business profile too large" };
  for (const [key, value] of bEntries) {
    if (!key.trim() || key.length > 60) return { ok: false, error: "Invalid business field" };
    if (typeof value === "string" && value.length > 200) {
      return { ok: false, error: `Business field too long: ${key}` };
    }
    if (typeof value !== "string" && typeof value !== "number") {
      return { ok: false, error: `Invalid business field: ${key}` };
    }
    if (typeof value === "number" && !Number.isFinite(value)) {
      return { ok: false, error: `Invalid business field: ${key}` };
    }
  }

  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    return { ok: false, error: "Invalid answers" };
  }

  const allowed = new Map<string, Set<number>>();
  categories.forEach((category) =>
    category.questions.forEach((question) =>
      allowed.set(question.id, new Set(question.answers.map((answer) => answer.points)))
    )
  );

  const answerEntries = Object.entries(answers);
  if (answerEntries.length === 0) return { ok: false, error: "No answers provided" };
  if (answerEntries.length > allowed.size) return { ok: false, error: "Too many answers provided" };

  for (const [id, points] of answerEntries) {
    const validPoints = allowed.get(id);
    if (!validPoints) return { ok: false, error: `Unknown question: ${id}` };
    if (typeof points !== "number" || !Number.isFinite(points) || !validPoints.has(points)) {
      return { ok: false, error: `Invalid answer for ${id}` };
    }
  }

  return { ok: true };
}
