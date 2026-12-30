"use client";
import AuditForm from "@/components/AuditForm";
import PageNav from "@/components/PageNav";

export default function AuditPage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-3xl mx-auto">
        <PageNav active="/audit" />
        <header className="mb-8">
          <p className="text-xs tracking-[0.25em] text-emerald-400 font-mono mb-3">BSTM · BUSINESS INTELLIGENCE</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Business Health Audit</h1>
          <p className="text-sm sm:text-base text-gray-400 max-w-xl leading-relaxed">
            Assess the systems behind your business, identify strengths and gaps, and receive practical improvement priorities.
          </p>
        </header>
        <AuditForm />
        <footer className="max-w-2xl mx-auto mt-10 pt-5 border-t border-white/10 text-xs text-gray-500 flex flex-wrap justify-between gap-2">
          <span>BSTM · Practical technology systems, built in Botswana.</span>
          <span>Your in-progress answers are saved locally in this browser so you can resume if you leave or refresh.</span>
        </footer>
      </div>
    </main>
  );
}
