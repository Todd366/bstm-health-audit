"use client";
import QuestionCard from "./QuestionCard";
import { CategoryBlock } from "@/lib/questions";

export default function CategorySection({
  category,
  answers,
  onAnswer,
  onNext,
  onBack,
  isLast,
}: {
  category: CategoryBlock;
  answers: Record<string, number>;
  onAnswer: (questionId: string, points: number) => void;
  onNext: () => void;
  onBack: () => void;
  isLast: boolean;
}) {
  const answeredCount = category.questions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = answeredCount === category.questions.length;

  return (
    <section aria-labelledby="category-heading" className="animate-slide-up">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <p className="text-xs text-emerald-400 font-mono tracking-widest mb-2">ASSESSMENT CATEGORY</p>
          <h2 id="category-heading" className="text-xl sm:text-2xl font-bold">{category.category}</h2>
        </div>
        <p className="text-xs text-gray-400 tabular-nums" aria-live="polite">
          {answeredCount} of {category.questions.length} answered
        </p>
      </div>
      <div className="space-y-4">
        {category.questions.map((q, index) => (
          <QuestionCard
            key={q.id}
            question={q}
            questionNumber={index + 1}
            selectedPoints={answers[q.id]}
            onSelect={onAnswer}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 mt-5">
        <button
          type="button"
          onClick={onBack}
          className="w-full py-3 rounded-xl border border-white/15 text-gray-300 hover:border-white/30 hover:text-white transition-colors"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!allAnswered}
          className="btn-primary w-full py-3 rounded-xl font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLast ? "Finish Audit" : "Next Category"}
        </button>
      </div>
      {!allAnswered && (
        <p className="text-xs text-gray-500 text-center mt-3">
          Answer all {category.questions.length} questions to continue.
        </p>
      )}
    </section>
  );
}
