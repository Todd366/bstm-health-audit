import { createHmac } from "node:crypto";
import { ratingLabel } from "./scoring";
import { requireHttpsEndpoint } from "./outboundUrl";

export const APP_VERSION = "1.1.0";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cleanRef(ref: unknown): string | null {
  return typeof ref === "string" && UUID.test(ref) ? ref.toLowerCase() : null;
}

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

export async function returnToActivation(
  ref: string,
  report: any,
  answers: Record<string, number>
): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.AUDIT_RETURN_KEY;
  if (!key) return { sent: false, error: "return key not configured" };

  let endpoint: URL;
  try {
    const base = requireHttpsEndpoint(
      process.env.ACTIVATION_URL || "https://bstm-v5.vercel.app",
      "Activation"
    );
    endpoint = new URL("/webhooks/health-audit", base);
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "Invalid Activation endpoint" };
  }

  const body = buildReturnBody(ref, report, answers);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      redirect: "manual",
      headers: {
        "Content-Type": "application/json",
        "x-bstm-timestamp": timestamp,
        "x-bstm-signature": signReturn(timestamp, body, key),
      },
      body,
      signal: controller.signal,
    });
    if (res.ok) return { sent: true };
    if (res.status >= 300 && res.status < 400) {
      return { sent: false, error: "Activation endpoint redirected the signed request; redirect refused" };
    }
    return { sent: false, error: `Activation responded ${res.status}` };
  } catch (err: any) {
    return { sent: false, error: err?.name === "AbortError" ? "Activation timeout" : "Activation network request failed" };
  } finally {
    clearTimeout(timer);
  }
}
