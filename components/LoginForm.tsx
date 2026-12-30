"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeAccountRedirect } from "@/lib/safeRedirect";

export default function LoginForm({ accountsEnabled }: { accountsEnabled: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "accounts-disabled") {
      setStatus("error");
      setMsg("Account sign-in is not configured. You can still complete assessments and use local history.");
    } else if (params.get("error")) {
      setStatus("error");
      setMsg("That sign-in link is invalid or expired. Request a new one.");
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!accountsEnabled) return;
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setStatus("error");
      setMsg("Enter a valid email address.");
      return;
    }
    setStatus("sending");
    const next = safeAccountRedirect(new URLSearchParams(window.location.search).get("next"));
    document.cookie = `bstm_next=${encodeURIComponent(next)}; path=/; max-age=900; SameSite=Lax`;
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) {
        setStatus("error");
        const message = error.message.toLowerCase();
        setMsg(
          message.includes("rate") || message.includes("too many")
            ? "Too many requests. Wait a few minutes and try again."
            : "Could not send the sign-in link. Check the address and account service, then try again."
        );
        return;
      }
      setStatus("sent");
      setMsg("Check your email for the sign-in link.");
    } catch {
      setStatus("error");
      setMsg("Sign-in is temporarily unavailable. Check the account configuration and try again.");
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <p className="text-xs tracking-[0.3em] text-emerald-400 mb-3 font-mono text-center">BSTM · ACCOUNT ACCESS</p>
        <h1 className="text-2xl font-bold text-center mb-3">Sign in</h1>
        {!accountsEnabled ? (
          <section className="card rounded-2xl p-5 mt-6 text-center" role="status">
            <p className="text-sm text-gray-300 leading-relaxed">
              Account sign-in is not enabled for this deployment. Business assessments, reports and device-local history remain available.
            </p>
            <a href="/audit" className="btn-primary inline-flex justify-center rounded-xl px-5 py-3 mt-5 font-semibold text-black">
              Start an assessment
            </a>
          </section>
        ) : (
          <form onSubmit={submit} className="card rounded-2xl p-5 space-y-4 mt-6">
            <label htmlFor="login-email" className="block text-xs text-gray-400 font-mono">EMAIL ADDRESS</label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="btn-primary w-full px-4 py-3 rounded-xl font-semibold text-black disabled:opacity-50"
            >
              {status === "sending" ? "Sending..." : "Email me a sign-in link"}
            </button>
          </form>
        )}
        {msg && (
          <p role="status" aria-live="polite" className={`text-sm mt-4 text-center ${status === "sent" ? "text-emerald-400" : "text-amber-300"}`}>
            {msg}
          </p>
        )}
        <p className="text-center text-xs text-gray-500 mt-6">
          <a href="/" className="hover:text-white">Return to Health Audit</a>
        </p>
      </div>
    </main>
  );
}
