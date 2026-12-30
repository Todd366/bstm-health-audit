"use client";
import { useEffect, useState } from "react";
import { normalizeELOSRecommendations, NormalizedELOSRecommendations } from "@/lib/elosRecommendations";

function slugify(name: string) {
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getELOSApiBase() {
  const configured = process.env.NEXT_PUBLIC_ELOS_ENDPOINT || "https://bstm-elos.vercel.app/api";
  const withoutIngestPath = configured.replace(/\/receive-audit\/?$/, "").replace(/\/+$/, "");
  return withoutIngestPath.endsWith("/api") ? withoutIngestPath : `${withoutIngestPath}/api`;
}

export default function BSTMRecommendations({ businessName }: { businessName: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "fail">("idle");
  const [report, setReport] = useState<NormalizedELOSRecommendations | null>(null);

  async function fetchRecommendations() {
    const businessId = slugify(businessName);
    if (!businessId) {
      setStatus("fail");
      return;
    }

    setStatus("loading");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const url = `${getELOSApiBase()}/read/intelligence-report?businessId=${encodeURIComponent(businessId)}`;
      const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
      if (!res.ok) throw new Error(`ELOS responded ${res.status}`);
      const normalized = normalizeELOSRecommendations(await res.json());
      if (!normalized) throw new Error("ELOS recommendation response is not ready");
      setReport(normalized);
      setStatus("ok");
    } catch {
      setStatus("fail");
    } finally {
      clearTimeout(timeout);
    }
  }

  useEffect(() => {
    fetchRecommendations();
    // The business name is fixed for the completed report view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === "loading" || status === "idle") {
    return (
      <div className="card rounded-2xl p-6 mb-6 text-center text-gray-400 text-sm" role="status" aria-live="polite">
        Fetching your BSTM department recommendations…
      </div>
    );
  }

  if (status === "fail" || !report) {
    return (
      <div className="card rounded-2xl p-6 mb-6 text-center" role="status" aria-live="polite">
        <p className="text-gray-400 text-sm mb-3">
          BSTM recommendations are not available yet. Your health audit report is still complete.
        </p>
        <button
          onClick={fetchRecommendations}
          className="btn-primary px-4 py-2 rounded-xl text-sm font-semibold text-black"
        >
          Try Again
        </button>
      </div>
    );
  }

  const longestRecommendation = Math.max(0, ...report.recommendations.map((item) => item.estimatedTimelineWeeks || 0));

  return (
    <section className="card rounded-2xl p-6 mb-6" aria-labelledby="bstm-recommendations-heading">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <div>
          <h3 id="bstm-recommendations-heading" className="font-bold">BSTM Recommended Departments</h3>
          {report.archetype && <p className="mt-1 text-xs text-gray-400">ELOS business archetype: {report.archetype}</p>}
        </div>
        {report.confidence !== undefined && <span className="text-xs text-gray-400">{report.confidence}% confidence</span>}
      </div>
      {report.recommendations.length === 0 ? (
        <p className="text-sm text-gray-400">No department recommendations have been generated yet.</p>
      ) : (
        <div className="space-y-3">
          {report.recommendations.map((recommendation) => (
            <article key={recommendation.department} className="flex items-center justify-between gap-3 bg-black/20 rounded-xl p-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm">#{recommendation.priority} — {recommendation.name}</p>
                {(recommendation.estimatedDifficulty || recommendation.estimatedTimelineWeeks !== undefined) && (
                  <p className="text-xs text-gray-400 mt-1">
                    {recommendation.estimatedDifficulty || "Difficulty not estimated"}
                    {recommendation.estimatedTimelineWeeks !== undefined ? ` · ~${recommendation.estimatedTimelineWeeks} weeks` : ""}
                  </p>
                )}
                {recommendation.reason && <p className="text-xs text-gray-500 mt-1">{recommendation.reason}</p>}
              </div>
              {recommendation.impact > 0 && (
                <span className="text-emerald-400 text-sm flex-shrink-0" aria-label={`Impact ${recommendation.impact} out of 5`}>
                  {"★".repeat(recommendation.impact)}
                </span>
              )}
            </article>
          ))}
        </div>
      )}
      {report.estimatedTimelineWeeks !== undefined && report.estimatedTimelineWeeks > 0 ? (
        <p className="text-xs text-gray-400 mt-4 text-center">Estimated full implementation: ~{report.estimatedTimelineWeeks} weeks</p>
      ) : longestRecommendation > 0 ? (
        <p className="text-xs text-gray-400 mt-4 text-center">Longest individual recommendation estimate: ~{longestRecommendation} weeks</p>
      ) : null}
    </section>
  );
}
