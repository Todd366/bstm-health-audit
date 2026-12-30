import ScoreCard from "./ScoreCard";
import CategoryScore from "./CategoryScore";
import DiagnosisCard from "./DiagnosisCard";
import ImprovementSuggestions from "./ImprovementSuggestions";

interface AuditReportData {
  business: {
    name?: string;
    industry?: string;
    location?: string;
  } | null;
  scores: {
    overall: number;
    categories: Record<string, number>;
  };
  diagnosis: {
    strengths: string[];
    weaknesses: string[];
  };
  generatedAt?: string;
}

function reportDate(value?: string) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

export default function ReportViewer({ report }: { report: AuditReportData }) {
  const business = report.business || {};

  return (
    <article className="mb-6" aria-labelledby="audit-report-title">
      <header className="mb-6 border-b border-white/10 pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-xs tracking-[0.2em] text-emerald-400">BSTM · BUSINESS INTELLIGENCE</p>
            <h2 id="audit-report-title" className="text-2xl font-bold tracking-tight sm:text-3xl">Business Health Report</h2>
            <p className="mt-2 text-sm text-gray-400">Assessment results and practical improvement priorities.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-right">
            <p className="text-[10px] font-mono tracking-widest text-gray-500">GENERATED</p>
            <time className="text-xs text-gray-300" dateTime={report.generatedAt || undefined}>{reportDate(report.generatedAt)}</time>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-[10px] font-mono tracking-widest text-gray-500">BUSINESS</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-gray-100">{business.name || "Not provided"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10px] font-mono tracking-widest text-gray-500">INDUSTRY</dt>
            <dd className="mt-1 break-words text-sm text-gray-300">{business.industry || "Not provided"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10px] font-mono tracking-widest text-gray-500">LOCATION</dt>
            <dd className="mt-1 break-words text-sm text-gray-300">{business.location || "Not provided"}</dd>
          </div>
        </dl>
      </header>

      <ScoreCard score={report.scores.overall} />

      <section className="card mb-6 rounded-2xl p-5 sm:p-6" aria-labelledby="category-breakdown-title">
        <div className="mb-4">
          <p className="mb-1 text-xs font-mono tracking-widest text-emerald-400">ASSESSMENT RESULTS</p>
          <h3 id="category-breakdown-title" className="font-bold">Category breakdown</h3>
        </div>
        {Object.entries(report.scores.categories).map(([name, score]) => (
          <CategoryScore key={name} name={name} score={score} />
        ))}
      </section>

      <DiagnosisCard
        strengths={report.diagnosis.strengths}
        weaknesses={report.diagnosis.weaknesses}
      />
      <ImprovementSuggestions weaknesses={report.diagnosis.weaknesses} />

      <p className="mt-5 text-xs leading-relaxed text-gray-500">
        This report reflects the information supplied in this self-assessment. It is an initial business-health
        diagnostic, not an independent financial, legal, statutory or technical audit.
      </p>
    </article>
  );
}
