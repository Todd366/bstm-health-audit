import Link from "next/link";
import PageNav from "@/components/PageNav";

const features = [
  { number: "01", title: "Measure", description: "Review seven practical areas of business health." },
  { number: "02", title: "Understand", description: "See your overall score and category-level results." },
  { number: "03", title: "Improve", description: "Turn the findings into clear next steps." },
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-5xl mx-auto">
        <PageNav active="/" />
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#14231f] via-[#111923] to-[#0d121b] px-6 py-12 sm:px-10 sm:py-16">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <p className="text-xs sm:text-sm tracking-[0.25em] text-emerald-300 font-mono mb-5">BSTM · FIELD INTELLIGENCE</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] mb-6">
              Understand the health of <span className="text-gradient">your business.</span>
            </h1>
            <p className="text-gray-300 text-base sm:text-lg leading-relaxed max-w-xl mb-8">
              A practical diagnostic across the systems that keep a business operating, serving customers and growing.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/audit"
                className="btn-primary inline-flex items-center justify-center rounded-xl px-7 py-4 font-semibold text-black"
              >
                Start free assessment <span className="ml-2" aria-hidden="true">→</span>
              </Link>
              <Link
                href="/history"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 px-7 py-4 font-medium text-gray-200 hover:border-white/30 hover:text-white transition-colors"
              >
                View audit history
              </Link>
            </div>
            <p className="text-xs text-gray-500 mt-5">7 categories · 14 questions · About 5 minutes · No signup required</p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3 mt-6" aria-label="How the assessment works">
          {features.map((feature) => (
            <article key={feature.number} className="card rounded-2xl p-5 sm:p-6">
              <p className="text-xs font-mono text-emerald-400 mb-5">{feature.number}</p>
              <h2 className="text-lg font-semibold mb-2">{feature.title}</h2>
              <p className="text-sm text-gray-400 leading-relaxed">{feature.description}</p>
            </article>
          ))}
        </section>

        <footer className="mt-10 border-t border-white/10 pt-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-gray-500">
          <span>BSTM · Practical technology systems, built in Botswana.</span>
          <span>Measure. Diagnose. Improve.</span>
        </footer>
      </div>
    </main>
  );
}
