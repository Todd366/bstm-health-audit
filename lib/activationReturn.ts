import { createHmac } from "node:crypto";
import { ratingLabel } from "./scoring";

export const APP_VERSION = "1.1.0";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A reference from BSTM Activation is a UUID; anything else is ignored, never trusted. */
export function cleanRef(ref: unknown): string | null {
  return typeof ref === "string" && UUID.test(ref) ? ref.toLowerCase() : null;
}

/** hex HMAC-SHA256 of "<timestamp>.<body>", the same rule BSTM Activation verifies. */
export function signReturn(timestamp: string, body: string, key: string): string {
  return createHmac("sha256", key).update(`${timestamp}.${body}`).digest("hex");
}

export function buildReturnBody(ref: string, report: any, answers: Record<string, number>): string {
  return JSON.stringify({
    ref,
    source: "business-health-audit",
    version: APP_VERSION,
    completedAt: report.generatedAt,
    rating: ratingLabel(report.healthScore),
    business: report.business,
    scores: { overall: report.healthScore, categories: report.categoryScores },
    diagnosis: report.diagnosis,
    answers,
  });
}

/**
 * Sends the finished audit back to BSTM Activation, signed. Safe to call twice: Activation
 * treats the same signed result as already recorded. Returns sent=true only on a 2xx.
 */
export async function returnToActivation(
  ref: string,
  report: any,
  answers: Record<string, number>
): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.AUDIT_RETURN_KEY;
  const base = (process.env.ACTIVATION_URL || "https://bstm-v5.vercel.app").replace(/\/$/, "");
  if (!key) return { sent: false, error: "return key not configured" };

  const body = buildReturnBody(ref, report, answers);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${base}/webhooks/health-audit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-bstm-timestamp": timestamp,
        "x-bstm-signature": signReturn(timestamp, body, key),
      },
      body,
      signal: controller.signal,
    });
    if (res.ok) return { sent: true };
    // The same result recorded earlier counts as success; any other refusal is reported.
    return { sent: false, error: `Activation responded ${res.status}` };
  } catch (err: any) {
    return { sent: false, error: err?.name === "AbortError" ? "Activation timeout" : err?.message || "unknown" };
  } finally {
    clearTimeout(timer);
  }
}
