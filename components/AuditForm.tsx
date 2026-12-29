"use client";
import { useEffect, useState } from "react";
import AuditIntro from "./AuditIntro";
import BusinessProfileForm, { BusinessData } from "./BusinessProfileForm";
import CategorySection from "./CategorySection";
import ProgressBar from "./ProgressBar";
import ScoreCard from "./ScoreCard";
import CategoryScore from "./CategoryScore";
import DiagnosisCard from "./DiagnosisCard";
import ImprovementSuggestions from "./ImprovementSuggestions";
import BSTMRecommendations from "./BSTMRecommendations";
import BSTMDiscoveryButton from "./BSTMDiscoveryButton";
import DebugPanel from "./DebugPanel";
import { loadQuestions } from "@/lib/questions";
import { calculateScores } from "@/lib/scoring";
import { generateDiagnosis } from "@/lib/diagnosis";
import { getSettings, addHistory } from "@/lib/localStore";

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

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("ref");
    if (r && /^[0-9a-f-]{36}$/i.test(r)) setRef(r);
  }, []);

  const totalSteps = categories.length + 2;
  const currentCategory = step >= 2 && step <= categories.length + 1 ? categories[step - 2] : null;

  async function finishAudit() {
    const scores = calculateScores(answers, categories);
    const diagnosis = generateDiagnosis(scores);
    const finalReport = { business, scores, diagnosis };
    const settings = getSettings();
    if (settings.saveHistory) {
      addHistory({
        business: (business || {}) as any,
        overall: scores.overall,
        categories: scores.categories,
        diagnosis,
      });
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
      else setSubmitStatus("fail");
      if (ref) setReturned("fail");
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <ProgressBar current={step} total={totalSteps} />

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
          <ScoreCard score={report.scores.overall} />
          <div className="card rounded-2xl p-6 mb-6">
            <h3 className="font-bold mb-4">Category Breakdown</h3>
            {Object.entries(report.scores.categories).map(([name, score]) => (
              <CategoryScore key={name} name={name} score={score as number} />
            ))}
          </div>
          <DiagnosisCard
            strengths={report.diagnosis.strengths}
            weaknesses={report.diagnosis.weaknesses}
          />
          <ImprovementSuggestions weaknesses={report.diagnosis.weaknesses} />
          {ref && (
            <div className="card rounded-2xl p-4 mb-6 text-sm" role="status">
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
          {!ref && submitStatus !== "idle" && (
            <div className="card rounded-2xl p-4 mb-6 text-sm" role="status" aria-live="polite">
              {submitStatus === "sending" && "Processing your assessment…"}
              {submitStatus === "ok" && "Your assessment has been processed."}
              {submitStatus === "fail" && "Your report is available on this page, but the server submission did not complete."}
              {submitError && <p className="text-amber-300 mt-2">{submitError}</p>}
            </div>
          )}
          {ref && submitError && returned !== "fail" && (
            <p className="text-amber-300 text-sm mb-4" role="status">{submitError}</p>
          )}
          <BSTMRecommendations businessName={business?.name || ""} />
          <BSTMDiscoveryButton />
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
