import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { areAccountsEnabled } from "@/lib/supabase/config";
import { safeAccountRedirect } from "@/lib/safeRedirect";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  if (!areAccountsEnabled()) return NextResponse.redirect(`${origin}/login?error=accounts-disabled`);
  const code = searchParams.get("code");

  let next = "/dashboard";
  const raw = request.cookies.get("bstm_next")?.value;
  if (raw) {
    try {
      next = safeAccountRedirect(decodeURIComponent(raw));
    } catch {
      next = "/dashboard";
    }
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(`${origin}${next}`);
      res.cookies.delete("bstm_next");
      return res;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
