"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteReportButton({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    const confirmed = window.confirm(
      "Delete this report from your BSTM account? This does not delete copies already sent to ELOS or Activation, or local browser history."
    );
    if (!confirmed || busy) return;

    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: "DELETE",
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "The report could not be deleted.");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The report could not be deleted.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 border-t border-white/10 pt-4">
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="rounded-lg border border-red-400/20 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/10 disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Delete account report"}
      </button>
      {error && <p className="mt-2 text-sm text-red-300" role="alert">{error}</p>}
      <p className="mt-2 text-xs text-gray-500">
        Deletes only the account copy. Local browser history and data already delivered to ELOS or Activation are separate.
      </p>
    </div>
  );
}
