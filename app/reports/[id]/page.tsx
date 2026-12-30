import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { areAccountsEnabled } from "@/lib/supabase/config";
import { ratingLabel } from "@/lib/scoring";
import { loadQuestions } from "@/lib/questions";
import { isValidReportId } from "@/lib/reportId";
import DeleteReportButton from "@/components/DeleteReportButton";

export const dynamic = "force-dynamic";

type StoredReport = {
  id: string;
  business: { name?: string; industry?: string; location?: string };
  health_score: number;
  category_scores: Record<string, number>;
  diagnosis: { strengths?: string[]; weaknesses?: string[] };
  answers: Record<string, number>;
  elos_status: "pending" | "sent" | "failed" | "skipped";
  elos_error: string | null;
  created_at: string;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" }).format(date);
}

export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  if (!areAccountsEnabled()) redirect("/login?error=accounts-disabled");

  const { id } = await params;
  if (!isValidReportId(id)) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { data, error } = await supabase
    .from("audit_reports")
    .select("id, business, health_score, category_scores, diagnosis, answers, elos_status, elos_error, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) notFound();

  const report = data as unknown as StoredReport;
  const questions = loadQuestions();
  const questionLookup = new Map(
    questions.flatMap((category) => category.questions.map((question) => [question.id, { ...question, category: category.category }] as const))
  );
  const answerRows = Object.entries(report.answers || {}).map(([questionId, points]) => {
    const question = questionLookup.get(questionId);
    const option = question?.answers.find((answer) => answer.points === points);
    return question ? { question, answer: option?.label || "Recorded response unavailable" } : null;
  }).filter((row): row is NonNullable<typeof row> => row !== null);

  const score = Math.max(0, Math.min(100, Number(report.health_score) || 0));
  const categories = Object.entries(report.category_scores || {});
  const strengths = Array.isArray(report.diagnosis?.strengths) ? report.diagnosis.strengths : [];
  const weaknesses = Array.isArray(report.diagnosis?.weaknesses) ? report.diagnosis.weaknesses : [];

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-sm text-emerald-300 hover:text-emerald-200">← Back to dashboard</Link>
            <p className="mt-5 mb-2 font-mono text-xs tracking-[0.2em] text-emerald-400">BSTM · ACCOUNT REPORT</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Business Health Report</h1>
            <p className="mt-2 text-sm text-gray-400">{formatDate(report.created_at)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <p className="text-xs text-gray-400">ELOS delivery</p>
            <p className="mt-1 font-semibold capitalize">{report.elos_status || "pending"}</p>
            {report.elos_status === "skipped" && <p className="mt-1 max-w-40 text-xs text-gray-400">Export was turned off for this assessment.</p>}
          </div>
        </header>

        <section className="card mb-5 rounded-2xl p-5 sm:p-6">
          <p className="text-xs font-mono tracking-widest text-gray-500">BUSINESS</p>
          <h2 className="mt-1 text-xl font-semibold">{report.business?.name || "Unnamed business"}</h2>
          <p className="mt-1 text-sm text-gray-400">
            {[report.business?.industry, report.business?.location].filter(Boolean).join(" · ") || "Business details not provided"}
          </p>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs text-gray-400">Overall health score</p>
              <p className="text-4xl font-bold tabular-nums">{Math.round(score)}<span className="ml-1 text-base font-normal text-gray-500">/100</span></p>
              <p className="mt-1 text-sm text-emerald-300">{ratingLabel(score)}</p>
            </div>
          </div>
        </section>

        <section className="card mb-5 rounded-2xl p-5">
          <h2 className="mb-4 font-semibold">Category results</h2>
          <div className="space-y-4">
            {categories.map(([name, raw]) => {
              const value = Math.max(0, Math.min(100, Number(raw) || 0));
              return (
                <div key={name}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="text-gray-300">{name}</span>
                    <span className="font-mono">{Math.round(value)}/100</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${name} score`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${value}%` }} />
                  </div>
                </div>
              );
            })}
            {categories.length === 0 && <p className="text-sm text-gray-400">Category scores are unavailable.</p>}
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-2">
          <div className="card rounded-2xl p-5">
            <h2 className="mb-3 font-semibold text-emerald-300">Strengths</h2>
            {strengths.length ? <ul className="list-disc space-y-2 pl-5 text-sm text-gray-300">{strengths.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-gray-400">No strengths recorded.</p>}
          </div>
          <div className="card rounded-2xl p-5">
            <h2 className="mb-3 font-semibold text-amber-200">Priority areas</h2>
            {weaknesses.length ? <ul className="list-disc space-y-2 pl-5 text-sm text-gray-300">{weaknesses.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-gray-400">No priority areas recorded.</p>}
          </div>
        </section>

        <section className="card mt-5 rounded-2xl p-5">
          <h2 className="mb-4 font-semibold">Assessment responses</h2>
          {answerRows.length ? (
            <ol className="space-y-4">
              {answerRows.map(({ question, answer }, index) => (
                <li key={question.id} className="border-b border-white/[0.07] pb-4 last:border-0 last:pb-0">
                  <p className="text-xs text-gray-500">{question.category} · Question {index + 1}</p>
                  <p className="mt-1 text-sm text-gray-200">{question.question}</p>
                  <p className="mt-1 text-sm text-emerald-300">{answer}</p>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-gray-400">Detailed responses are unavailable for this report.</p>}
        </section>

        {report.elos_status === "failed" && report.elos_error && (
          <p className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4 text-sm text-amber-200">
            ELOS delivery reported an issue: {report.elos_error}
          </p>
        )}

        <p className="mt-6 text-xs leading-relaxed text-gray-500">
          This report reflects information supplied in the business self-assessment. It is not an independent financial, legal, statutory or technical audit.
        </p>

        <DeleteReportButton reportId={report.id} />
      </div>
    </main>
  );
}
