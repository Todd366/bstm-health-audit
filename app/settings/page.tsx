"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import PageNav from "@/components/PageNav";
import { getSettings, saveSettings, clearHistory, getHistory, LocalSettings } from "@/lib/localStore";

export default function SettingsPage() {
  const [s, setS] = useState<LocalSettings>({ autoExportElos: false, saveHistory: true });
  const [count, setCount] = useState(0);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setS(getSettings());
    setCount(getHistory().length);
  }, []);

  function toggle(key: keyof LocalSettings) {
    const next = { ...s, [key]: !s[key] };
    if (saveSettings(next)) {
      setS(next);
      setMsg("Saved on this device.");
    } else {
      setMsg("Could not save. Your previous setting remains active; browser storage may be blocked.");
    }
  }

  function wipe() {
    if (!window.confirm("Delete all saved audits on this device?")) return;
    const cleared = clearHistory();
    setCount(getHistory().length);
    setMsg(cleared ? "Local history cleared." : "Could not clear local history. Browser storage may be blocked.");
  }

  const row = (key: keyof LocalSettings, title: string, desc: string) => (
    <label className="card rounded-2xl p-4 flex items-start gap-4 cursor-pointer">
      <input
        type="checkbox"
        checked={s[key]}
        onChange={() => toggle(key)}
        className="mt-1 h-5 w-5 accent-emerald-500"
      />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-gray-400">{desc}</span>
      </span>
    </label>
  );

  return (
    <main className="min-h-screen p-6 max-w-xl mx-auto">
      <PageNav active="/settings" />
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <div className="space-y-3 mb-8">
        {row("autoExportElos", "Send results to ELOS", "Off by default. Legacy on-by-default preferences are reset to off once; enable it here to opt in again. When enabled, the server attempts a separate ELOS export. ELOS observations may be publicly retrievable through the current ELOS read API. Delivery also requires the server-side endpoint and ingest secret; this setting is stored on this device.")}
        {row("saveHistory", "Save audit history on this device", "Keeps up to 50 completed assessments, including answers and results, in this browser. This is separate from account reports.")}
      </div>
      <div className="card rounded-2xl p-4 flex items-center justify-between">
        <div>
          <div className="font-medium">Saved audits</div>
          <div className="text-sm text-gray-400">{count} on this device</div>
        </div>
        <button onClick={wipe} disabled={count === 0} className="text-sm text-red-400 disabled:opacity-40">
          Delete all
        </button>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-gray-500">
        These controls affect this browser only. They do not delete reports already stored in a signed-in account or data already delivered to ELOS or Activation.
      </p>
      <p className="mt-4 text-xs text-gray-500">
        <Link href="/data-handling" className="text-emerald-300 hover:text-emerald-200">How assessment data is handled</Link>
      </p>
      {msg && <p role="status" className={`text-sm mt-4 ${msg.startsWith("Could not") ? "text-amber-300" : "text-emerald-400"}`}>{msg}</p>}
    </main>
  );
}
