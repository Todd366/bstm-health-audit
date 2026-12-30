import type { SupabaseClient } from "@supabase/supabase-js";

export async function saveReport(
  supabase: SupabaseClient,
  userId: string,
  report: any,
  answers: Record<string, number>
): Promise<string> {
  const { data, error } = await supabase
    .from("audit_reports")
    .insert({
      user_id: userId,
      business: report.business,
      health_score: report.healthScore,
      category_scores: report.categoryScores,
      diagnosis: report.diagnosis,
      answers,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function markElosStatus(
  supabase: SupabaseClient,
  reportId: string,
  status: "sent" | "failed" | "skipped",
  error?: string
) {
  const { error: updateError } = await supabase
    .from("audit_reports")
    .update({
      elos_status: status,
      elos_error: status === "failed" ? (error ?? "unknown").slice(0, 300) : null,
    })
    .eq("id", reportId);
  if (updateError) console.error("[storage] markElosStatus failed:", updateError.message);
}
