export default function QuestionCard({
  question,
  questionNumber,
  selectedPoints,
  onSelect,
}: {
  question: { id: string; question: string; answers: { value: string; label: string; points: number }[] };
  questionNumber: number;
  selectedPoints?: number;
  onSelect: (id: string, points: number) => void;
}) {
  const groupId = `question-${question.id}`;

  return (
    <fieldset className="card rounded-2xl p-5 min-w-0">
      <legend className="sr-only">{question.question}</legend>
      <div className="flex items-start gap-3 mb-4">
        <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 flex items-center justify-center font-mono">
          {questionNumber}
        </span>
        <p id={groupId} className="font-medium leading-relaxed">{question.question}</p>
      </div>
      <div className="grid gap-2" role="group" aria-labelledby={groupId}>
        {question.answers.map((answer) => {
          const isSelected = selectedPoints === answer.points;
          return (
            <button
              key={answer.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(question.id, answer.points)}
              className={`text-left px-4 py-3 rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isSelected
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 bg-white/[0.02] text-gray-300 hover:border-white/25"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span>{answer.label}</span>
                <span className={isSelected ? "text-emerald-400" : "text-transparent"} aria-hidden="true">✓</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
