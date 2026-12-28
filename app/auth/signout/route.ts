import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { areAccountsEnabled } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!areAccountsEnabled()) return NextResponse.redirect(new URL("/", request.url), { status: 303 });
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
