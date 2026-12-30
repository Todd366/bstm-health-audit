import { NextRequest, NextResponse } from "next/server";
import { calculateScores } from "@/lib/scoring";
import { generateDiagnosis } from "@/lib/diagnosis";
import { buildReport } from "@/lib/report";
import { exportToELOS } from "@/lib/elosExport";
import { validateAuditPayload } from "@/lib/validation";
import { loadQuestions } from "@/lib/questions";
import { saveReport, markElosStatus } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { areAccountsEnabled } from "@/lib/supabase/config";
import { cleanRef, returnToActivation } from "@/lib/activationReturn";
import { BodyTooLargeError, readLimitedBody } from "@/lib/readLimitedBody";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";
  if (!/^application\/json(?:\s*;|\s*$)/i.test(contentType)) {
    return json({ error: "Content-Type must be application/json" }, 415);
  }

  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return json({ error: "Request body is too large" }, 413);
  }

  let body: any;
  try {
    const raw = await readLimitedBody(req.body, MAX_BODY_BYTES);
    body = JSON.parse(raw);
  } catch (err) {
    if (err instanceof BodyTooLargeError) {
      return json({ error: "Request body is too large" }, 413);
    }
    return json({ error: "Invalid JSON" }, 400);
  }

  if (body?.operation !== undefined && body.operation !== "retry-activation") {
    return json({ error: "Unsupported operation" }, 400);
  }
  if (body?.exportToElos !== undefined && typeof body.exportToElos !== "boolean") {
    return json({ error: "exportToElos must be a boolean" }, 400);
  }
  const ref = body?.ref == null ? null : cleanRef(body.ref);
  if (body?.ref != null && !ref) {
    return json({ error: "Invalid Activation reference" }, 400);
  }

  const categories = loadQuestions();
  const check = validateAuditPayload(body, categories);
  if (!check.ok) return json({ error: check.error || "Invalid audit payload" }, 400);

  const scores = calculateScores(body.answers, categories);
  const diagnosis = generateDiagnosis(scores);
  const report = buildReport(body.business, scores, diagnosis);

  // A retry only repeats the Activation hand-off. It must not create another
  // report row or send a second ELOS export for the same completed assessment.
  if (body.operation === "retry-activation") {
    if (!ref) return json({ error: "A valid Activation reference is required" }, 400);
    const activation = await returnToActivation(ref, report, body.answers);
    return json({
      activation: { sent: activation.sent, error: activation.error || null },
      retried: true,
    });
  }

  let reportId: string | null = null;
  let persistenceError: string | null = null;
  let persistenceStatus: "saved" | "not-signed-in" | "accounts-disabled" | "failed" = "accounts-disabled";
  if (areAccountsEnabled()) {
    persistenceStatus = "not-signed-in";
    try {
      const supabase = await createClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (user) {
        reportId = await saveReport(supabase, user.id, report, body.answers);
        persistenceStatus = "saved";
      }
    } catch (err) {
      persistenceStatus = "failed";
      persistenceError = "Report could not be saved to the account";
      console.error("[submit-audit] persistence failed:", err);
    }
  }

  const elosSkipped = body.exportToElos === false;
  const elos = elosSkipped ? { sent: false, error: undefined } : await exportToELOS(report);
  if (!elos.sent && !elosSkipped) {
    console.error("[submit-audit] ELOS export failed:", elos.error);
  }

  if (areAccountsEnabled() && reportId) {
    try {
      const supabase = await createClient();
      await markElosStatus(supabase, reportId, elosSkipped ? "skipped" : elos.sent ? "sent" : "failed", elos.error);
    } catch (err) {
      console.error("[submit-audit] could not update ELOS status:", err);
    }
  }

  const activation = ref ? await returnToActivation(ref, report, body.answers) : null;
  if (activation && !activation.sent) {
    console.error("[submit-audit] Activation return failed:", activation.error);
  }

  return json({
    report,
    saved: !!reportId,
    persistenceStatus,
    persistenceError,
    elosSent: elos.sent,
    elosSkipped,
    elosError: elosSkipped || elos.sent ? null : elos.error || null,
    activation: activation
      ? { sent: activation.sent, error: activation.error || null }
      : null,
  });
}
