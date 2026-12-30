import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { areAccountsEnabled } from "@/lib/supabase/config";
import { isValidReportId } from "@/lib/reportId";

export const dynamic = "force-dynamic";

function json(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!areAccountsEnabled()) {
    return json({ error: "Account report deletion is not enabled" }, 503);
  }

  const { id } = await params;
  if (!isValidReportId(id)) return json({ error: "Report not found" }, 404);

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return json({ error: "Sign in to delete this report" }, 401);

  const { data, error } = await supabase
    .from("audit_reports")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[delete-report] database delete failed:", error);
    return json({ error: "The report could not be deleted. Try again." }, 500);
  }
  if (!data) return json({ error: "Report not found" }, 404);

  return json({ deleted: true });
}
