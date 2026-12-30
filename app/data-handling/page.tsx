import PageNav from "@/components/PageNav";

const sections = [
  {
    title: "Stored in this browser",
    body: "The business profile, preferences, in-progress assessment draft, and optional local assessment history use this browser's local storage on this device. Browser storage can be cleared by the browser or device. Local history is limited to the 50 most recent completed assessments and includes their answers, scores, and diagnosis when history saving is enabled.",
  },
  {
    title: "Stored in an account",
    body: "When account features are enabled and you are signed in, the completed report is saved to the configured Supabase project. The saved report includes the business profile, overall and category scores, diagnosis, and assessment answers. Account saving is optional and its outcome is shown after submission.",
  },
  {
    title: "Shared with ELOS",
    body: "ELOS sharing is off by default, including for devices upgrading from the previous on-by-default setting. The user must enable it again to opt in. When the user enables the ELOS setting, the server attempts to send the business profile, scores, diagnosis, and timestamp to the configured ELOS endpoint. The server-side ELOS_INGEST_KEY is required. The result screen reports whether the export succeeded; enabling the setting alone does not confirm delivery.",
  },
  {
    title: "ELOS data visibility",
    body: "The current ELOS read API includes an unauthenticated observations endpoint that lists records from the business-health-audit source. That endpoint can return the business profile, health score, category scores, diagnosis, and timestamp sent by this application. Treat information sent to ELOS as potentially publicly retrievable until ELOS access controls are changed and verified. The Health Audit does not send the individual question answers to ELOS.",
  },
  {
    title: "Returned to BSTM Activation",
    body: "When the assessment was opened with a valid Activation reference, the server attempts a separate signed hand-off. That payload includes the reference, business profile, scores, diagnosis, and assessment answers. This is separate from ELOS export and account saving.",
  },
];

export default function DataHandlingPage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <PageNav active="/data-handling" />
        <header className="mb-8">
          <p className="mb-2 font-mono text-xs tracking-[0.2em] text-emerald-400">BSTM · TRANSPARENCY</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">How assessment data is handled</h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-400">
            This page describes the data flows implemented in this application. It is an operational explanation, not a complete legal privacy policy.
          </p>
        </header>

        <div className="space-y-4">
          {sections.map((section) => (
            <section key={section.title} className="card rounded-2xl p-5 sm:p-6">
              <h2 className="mb-2 font-semibold">{section.title}</h2>
              <p className="text-sm leading-relaxed text-gray-300">{section.body}</p>
            </section>
          ))}
        </div>

        <section className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5">
          <h2 className="mb-2 font-semibold text-amber-200">Details not yet established here</h2>
          <p className="text-sm leading-relaxed text-gray-300">
            This repository does not establish the production data-retention period, the full operational access arrangements, or a verified privacy contact. You can delete an individual signed-in account report from its detail page when account features are enabled; this removes only the Supabase account copy, not local history or copies already delivered to ELOS or Activation. Those matters must be confirmed with the actual deployment and database operator before a formal privacy policy is published.
          </p>
        </section>

        <p className="mt-6 text-xs leading-relaxed text-gray-500">
          Do not enter information you are not comfortable submitting through the selected assessment and integration flows.
        </p>
      </div>
    </main>
  );
}
