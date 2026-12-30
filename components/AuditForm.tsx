"use client";
import { useEffect, useRef, useState } from "react";
import AuditIntro from "./AuditIntro";
import BusinessProfileForm, { BusinessData } from "./BusinessProfileForm";
import CategorySection from "./CategorySection";
import ProgressBar from "./ProgressBar";
import ReportViewer from "./ReportViewer";
import BSTMRecommendations from "./BSTMRecommendations";
import BSTMDiscoveryButton from "./BSTMDiscoveryButton";
import DebugPanel from "./DebugPanel";
import { loadQuestions } from "@/lib/questions";
import { calculateScores } from "@/lib/scoring";
import { generateDiagnosis } from "@/lib/diagnosis";
import { getSettings, addHistory, getAuditDraft, saveAuditDraft, clearAuditDraft } from "@/lib/localStore";

const categories = loadQuestions();

export default function AuditForm() {
  const [step, setStep] = useState(0);
  const [business, setBusiness] = useState<BusinessData | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitStatus, setSubmitStatus] = useState<"idle" | "sending" | "ok" | "fail">("idle");
  const [report, setReport] = useState<any>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [returned, setReturned] = useState<"none" | "sending" | "sent" | "fail">("none");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [persistenceStatus, setPersistenceStatus] = useState<"unknown" | "saved" | "not-signed-in" | "accounts-disabled" | "failed">("unknown");
  const [elosStatus, setElosStatus] = useState<"unknown" | "sent" | "failed" | "skipped">("unknown");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [localHistoryStatus, setLocalHistoryStatus] = useState<"saved" | "disabled" | "failed" | "not-attempted">("not-attempted");
  const finishingRef = useRef(false);
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("ref");
    if (r && /^[0-9a-f-]{36}$/i.test(r)) setRef(r);

    const draft = getAuditDraft();
    if (draft) {
      setStep(Math.min(draft.step, categories.length + 1));
      setBusiness(draft.business);
      const validAnswers: Record<string, number> = {};
      categories.forEach((category) => category.questions.forEach((question) => {
        const value = draft.answers[question.id];
        if (typeof value === "number" && question.answers.some((option) => option.points === value)) {
          validAnswers[question.id] = value;
        }
      }));
      setAnswers(validAnswers);
      setDraftRestored(true);
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded || step < 1 || step > categories.length + 1 || report) return;
    saveAuditDraft({ step, business, answers });
  }, [draftLoaded, step, business, answers, report]);

  const totalSteps = categories.length + 2;
  const currentCategory = step >= 2 && step <= categories.length + 1 ? categories[step - 2] : null;

  async function finishAudit() {
    if (finishingRef.current) return;
    finishingRef.current = true;
    clearAuditDraft();
    setDraftRestored(false);
    const scores = calculateScores(answers, categories);
    const diagnosis = generateDiagnosis(scores);
    const finalReport = { business, scores, diagnosis, generatedAt: new Date().toISOString() };
    const settings = getSettings();
    if (settings.saveHistory) {
      const saved = addHistory({
        business: (business || {}) as any,
        overall: scores.overall,
        categories: scores.categories,
        diagnosis,
        answers,
      });
      setLocalHistoryStatus(saved ? "saved" : "failed");
    } else {
      setLocalHistoryStatus("disabled");
    }
    setReport(finalReport);
    setStep(categories.length + 2);

    await submitToServer(settings.autoExportElos);
  }

  async function submitToServer(exportToElos: boolean, operation?: "retry-activation") {
    const isActivationRetry = operation === "retry-activation";
    if (isActivationRetry) setReturned("sending");
    else setSubmitStatus("sending");
    setSubmitError(null);

    try {
      const res = await fetch("/api/submit-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business,
          answers,
          exportToElos,
          ref,
          ...(operation ? { operation } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Audit submission failed (${res.status})`);

      if (isActivationRetry) {
        setReturned(data?.activation?.sent ? "sent" : "fail");
        if (!data?.activation?.sent) setSubmitError(data?.activation?.error || "Activation has not confirmed receipt.");
        return;
      }

      setSubmitStatus("ok");
      setPersistenceStatus(data?.persistenceStatus || (data?.saved ? "saved" : "unknown"));
      setElosStatus(data?.elosSkipped === true ? "skipped" : data?.elosSent === true ? "sent" : "failed");
      setSubmitError(data?.persistenceError || data?.elosError || null);
      if (ref) {
        setReturned(data?.activation?.sent ? "sent" : "fail");
        if (!data?.activation?.sent) {
          setSubmitError(data?.activation?.error || data?.persistenceError || data?.elosError || "Activation has not confirmed receipt.");
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected submission error occurred.";
      setSubmitError(message);
      if (isActivationRetry) setReturned("fail");
      else {
        setSubmitStatus("fail");
        setPersistenceStatus("unknown");
        setElosStatus("failed");
      }
      if (ref) setReturned("fail");
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <ProgressBar current={step} total={totalSteps} />

      {draftRestored && step > 0 && step <= categories.length + 1 && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 text-sm sm:flex-row sm:items-center sm:justify-between" role="status">
          <div>
            <p className="font-semibold text-emerald-200">Your assessment draft was restored.</p>
            <p className="mt-1 text-xs text-gray-400">Progress is saved locally in this browser on this device.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAuditDraft();
              setDraftRestored(false);
              setStep(0);
              setBusiness(null);
              setAnswers({});
            }}
            className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-gray-300 hover:bg-white/[0.06]"
          >
            Discard draft and start over
          </button>
        </div>
      )}

      {step === 0 && <AuditIntro onStart={() => setStep(1)} />}

      {step === 1 && (
        <BusinessProfileForm
          initialData={business}
          onNext={(data) => {
            setBusiness(data);
            setStep(2);
          }}
        />
      )}

      {currentCategory && (
        <CategorySection
          category={currentCategory}
          answers={answers}
          onAnswer={(id, points) => setAnswers((prev) => ({ ...prev, [id]: points }))}
          onNext={() => (step === categories.length + 1 ? finishAudit() : setStep(step + 1))}
          onBack={() => setStep((current) => Math.max(1, current - 1))}
          isLast={step === categories.length + 1}
        />
      )}

      {report && step === categories.length + 2 && (
        <div>
          <ReportViewer report={report} />

          {localHistoryStatus !== "not-attempted" && (
            <p className="card mb-5 rounded-xl p-4 text-sm" role="status">
              {localHistoryStatus === "saved" && <span className="text-emerald-300">A copy of this assessment, including its answers, was saved in this browser on this device.</span>}
              {localHistoryStatus === "disabled" && <span className="text-gray-300">Local history saving is turned off. This report will not appear in this device's history.</span>}
              {localHistoryStatus === "failed" && <span className="text-amber-300">The report is displayed here, but browser storage did not confirm that it was saved to local history. Print or save a PDF copy before leaving this page.</span>}
            </p>
          )}

          {ref && (
            <div className="card rounded-2xl p-4 mb-6 text-sm no-print" role="status" aria-live="polite">
              {returned === "sending" && "Sending your result to BSTM…"}
              {returned === "sent" && "Your result has been sent to BSTM. You can close this page and read it in your BSTM account."}
              {returned === "fail" && (
                <>
                  <p className="mb-2">We could not send your result to BSTM yet. Your answers are still here.</p>
                  {submitError && <p className="text-amber-300 mb-3">{submitError}</p>}
                  <button onClick={() => submitToServer(false, "retry-activation")} className="w-full rounded-xl py-3 border border-gray-600">
                    Try sending again
                  </button>
                </>
              )}
            </div>
          )}
          {submitStatus !== "idle" && (
            <div className="card rounded-2xl p-4 mb-6 text-sm no-print" role="status" aria-live="polite">
              {submitStatus === "sending" && "Processing your assessment…"}
              {submitStatus === "fail" && "Your report is available on this page, but the server did not confirm processing."}
              {submitStatus === "ok" && persistenceStatus === "saved" && (
                <p className="text-emerald-300">Your report was saved to your BSTM account. You can reopen it from your dashboard.</p>
              )}
              {submitStatus === "ok" && persistenceStatus === "not-signed-in" && (
                <p>Your assessment was processed, but it was not saved to an account because you were not signed in. This report remains available on this page.</p>
              )}
              {submitStatus === "ok" && persistenceStatus === "accounts-disabled" && (
                <p>Your assessment was processed. Account saving is not enabled on this service, so this report was not saved to an account.</p>
              )}
              {submitStatus === "ok" && persistenceStatus === "failed" && (
                <p className="text-amber-300">Your assessment was processed, but saving it to your account failed. This report remains available on this page; it is not in your account history.</p>
              )}
              {submitStatus === "ok" && persistenceStatus === "unknown" && (
                <p className="text-amber-300">Your assessment was processed, but the account-saving outcome could not be confirmed.</p>
              )}
              {submitError && <p className="text-amber-300 mt-2">{submitError}</p>}
            </div>
          )}
          {ref && submitError && returned !== "fail" && (
            <p className="text-amber-300 text-sm mb-4 no-print" role="status">{submitError}</p>
          )}
          <div className="no-print">
            {elosStatus === "sent" ? (
              <BSTMRecommendations businessName={business?.name || ""} />
            ) : (
              <div className="card rounded-2xl p-5 mb-6 text-sm" role="status" aria-live="polite">
                {elosStatus === "unknown" && <p className="text-gray-400">ELOS delivery status is not confirmed. Previous recommendations are not shown.</p>}
                {elosStatus === "skipped" && <p className="text-gray-400">ELOS sharing was turned off for this assessment. Recommendations from earlier assessments are not shown.</p>}
                {elosStatus === "failed" && <p className="text-amber-200">ELOS did not confirm receipt of this assessment. Recommendations from earlier assessments are not shown.</p>}
              </div>
            )}
            <BSTMDiscoveryButton />
          </div>
          <button
            onClick={() => window.print()}
            className="no-print w-full card rounded-xl py-3 mt-3 text-sm text-gray-300 hover:text-white"
          >
            Print / save as PDF
          </button>
        </div>
      )}

      <DebugPanel
        state={{
          step,
          totalSteps,
          categoriesLoaded: categories.length,
          business,
          answersCollected: Object.keys(answers).length,
          answers,
          report,
          elosExportStatus: submitStatus,
        }}
      />
    </div>
  );
}
