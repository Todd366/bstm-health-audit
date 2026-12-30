"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageNav from "@/components/PageNav";
import { HistoryEntry, getHistory, deleteHistory } from "@/lib/localStore";
import { ratingLabel } from "@/lib/scoring";
import { loadQuestions } from "@/lib/questions";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

const questionLookup = new Map(
  loadQuestions().flatMap((category) =>
    category.questions.map((question) => [question.id, { ...question, category: category.category }] as const)
  )
);

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryEntry[] | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setItems(getHistory());
  }, []);

  function remove(id: string) {
    if (!window.confirm("Delete this saved audit from this device? This cannot be undone.")) return;
    if (!deleteHistory(id)) {
      setMessage("Could not delete this audit from browser storage. It is still saved on this device.");
      return;
    }
    setItems(getHistory());
    setMessage("Saved audit deleted from this device.");
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <PageNav active="/history" />
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 font-mono text-xs tracking-[0.2em] text-emerald-400">BUSINESS INTELLIGENCE</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Audit history</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-400">
              Review previous assessments saved in this browser and track changes between completed audits.
            </p>
          </div>
          <Link href="/audit" className="btn-primary inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-[#07130f]">
            Start a new audit <span className="ml-2" aria-hidden="true">→</span>
          </Link>
        </header>

        {message && <p className="mb-4 text-sm text-gray-300" role="status">{message}</p>}

        {items === null ? (
          <div className="card rounded-2xl p-6 text-sm text-gray-400" role="status">Loading saved audits…</div>
        ) : items.length === 0 ? (
          <section className="card rounded-2xl px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-xl text-emerald-300" aria-hidden="true">＋</div>
            <h2 className="text-lg font-semibold">No saved audits yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-400">
              Complete a business health assessment with history saving enabled. Your saved results will appear here on this device.
            </p>
            <Link href="/audit" className="mt-5 inline-flex rounded-xl border border-emerald-400/30 px-5 py-3 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/10">
              Begin your first audit
            </Link>
          </section>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">{items.length} saved {items.length === 1 ? "assessment" : "assessments"} · newest first</p>
            {items.map((entry, index) => {
              const previous = items[index + 1];
              const delta = previous ? entry.overall - previous.overall : null;
              const score = Math.round(entry.overall);
              return (
                <article key={entry.id} className="card rounded-2xl p-4 sm:p-5">
                  <details>
                    <summary className="flex cursor-pointer list-none flex-col gap-3 rounded-lg focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold">{entry.business?.name || "Unnamed business"}</h2>
                        <p className="mt-1 text-xs text-gray-400">
                          <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
                          {entry.business?.industry ? ` · ${entry.business.industry}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <div className="text-2xl font-bold tabular-nums">{score}<span className="ml-1 text-xs font-normal text-gray-500">/100</span></div>
                          <div className="text-xs text-emerald-400">{ratingLabel(entry.overall)}</div>
                        </div>
                        {delta !== null && (
                          <span className={`min-w-14 rounded-lg px-2 py-1 text-center text-xs font-semibold tabular-nums ${delta > 0 ? "bg-emerald-400/10 text-emerald-300" : delta < 0 ? "bg-red-400/10 text-red-300" : "bg-white/5 text-gray-400"}`}>
                            {delta > 0 ? "+" : ""}{Math.round(delta)} pts
                          </span>
                        )}
                        <span className="text-xs text-gray-500" aria-hidden="true">Details⌄</span>
                      </div>
                    </summary>

                    <div className="mt-5 border-t border-white/10 pt-5">
                      <h3 className="mb-3 text-xs font-mono tracking-widest text-gray-500">CATEGORY RESULTS</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Object.entries(entry.categories).map(([name, rawScore]) => {
                          const value = Math.max(0, Math.min(100, Number(rawScore) || 0));
                          return (
                            <div key={name} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                <span className="text-gray-300">{name}</span>
                                <span className="font-mono text-gray-200">{Math.round(value)}</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${name} score`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
                                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${value}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {entry.answers && Object.keys(entry.answers).length > 0 && (
                        <div className="mt-5">
                          <h3 className="mb-3 text-xs font-mono tracking-widest text-gray-500">ASSESSMENT RESPONSES</h3>
                          <ol className="space-y-3">
                            {Object.entries(entry.answers).map(([questionId, points], responseIndex) => {
                              const question = questionLookup.get(questionId);
                              const answer = question?.answers.find((option) => option.points === points)?.label;
                              if (!question) return null;
                              return (
                                <li key={questionId} className="border-b border-white/[0.07] pb-3 last:border-0">
                                  <p className="text-xs text-gray-500">{question.category} · Question {responseIndex + 1}</p>
                                  <p className="mt-1 text-sm text-gray-200">{question.question}</p>
                                  <p className="mt-1 text-sm text-emerald-300">{answer || "Recorded response unavailable"}</p>
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      )}

                      {entry.diagnosis.weaknesses.length > 0 && (
                        <div className="mt-5">
                          <h3 className="mb-2 text-xs font-mono tracking-widest text-gray-500">PRIORITY AREAS</h3>
                          <div className="flex flex-wrap gap-2">
                            {entry.diagnosis.weaknesses.map((weakness) => (
                              <span key={weakness} className="rounded-full border border-amber-400/15 bg-amber-400/[0.06] px-3 py-1.5 text-xs text-amber-200">{weakness}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
                        <button type="button" onClick={() => remove(entry.id)} className="rounded-lg px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                          Delete saved audit
                        </button>
                      </div>
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-8 text-xs leading-relaxed text-gray-500">
          Saved history is stored in this browser on this device. Clearing browser data or changing devices may make these records unavailable.
        </p>
      </div>
    </main>
  );
}
