import Link from "next/link";
import PageNav from "@/components/PageNav";

const features = [
  { number: "01", title: "Measure", description: "Review seven practical areas that influence day-to-day business performance." },
  { number: "02", title: "Understand", description: "See your overall health score, category results and areas that need attention." },
  { number: "03", title: "Improve", description: "Use clear priorities to decide what to strengthen next." },
];

const categories = [
  "Digital Presence",
  "Marketing & Customer Growth",
  "Financial Management",
  "Operations",
  "Technology Readiness",
  "Customer Experience",
  "Growth & Strategy",
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <PageNav active="/" />

        <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#142720] via-[#111b24] to-[#0d121b] px-6 py-11 shadow-2xl shadow-black/20 sm:px-10 sm:py-16 lg:px-14">
          <div className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-40 right-1/4 -z-10 h-72 w-72 rounded-full bg-cyan-400/[0.06] blur-3xl" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              BSTM · BUSINESS INTELLIGENCE
            </div>
            <h1 className="mb-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Know the health of <span className="text-gradient">your business.</span>
            </h1>
            <p className="mb-8 max-w-xl text-base leading-relaxed text-gray-300 sm:text-lg">
              A structured business self-assessment that turns your answers into a clear picture of strengths, gaps and practical improvement priorities.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/audit" className="btn-primary inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-3.5 font-semibold text-[#07130f]">
                Start business assessment <span className="ml-2" aria-hidden="true">→</span>
              </Link>
              <Link href="/history" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/15 bg-white/[0.03] px-6 py-3.5 font-medium text-gray-200 transition-colors hover:border-white/30 hover:bg-white/[0.06] hover:text-white">
                View saved audits
              </Link>
            </div>
            <p className="mt-5 text-xs text-gray-400">7 categories <span className="mx-1.5 text-gray-600">·</span> 14 questions <span className="mx-1.5 text-gray-600">·</span> About 5 minutes <span className="mx-1.5 text-gray-600">·</span> No signup required</p>
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-3" aria-label="How the assessment works">
          {features.map((feature) => (
            <article key={feature.number} className="card rounded-2xl p-5 sm:p-6">
              <p className="mb-4 font-mono text-xs tracking-widest text-emerald-400">{feature.number}</p>
              <h2 className="mb-2 text-lg font-semibold">{feature.title}</h2>
              <p className="text-sm leading-relaxed text-gray-400">{feature.description}</p>
            </article>
          ))}
        </section>

        <section className="card mt-6 rounded-2xl p-5 sm:p-6" aria-labelledby="coverage-heading">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-mono tracking-widest text-emerald-400">ASSESSMENT COVERAGE</p>
              <h2 id="coverage-heading" className="text-lg font-semibold">Seven areas of business health</h2>
            </div>
            <p className="text-xs text-gray-500">A structured starting point, not a statutory audit.</p>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {categories.map((category, index) => (
              <li key={category} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 text-sm text-gray-300">
                <span className="mr-2 font-mono text-xs text-emerald-400">0{index + 1}</span>{category}
              </li>
            ))}
          </ul>
        </section>

        <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-gray-500 sm:flex-row">
          <span>BSTM · Practical technology systems, built in Botswana.</span>
          <span>Measure. Diagnose. Improve.</span>
        </footer>
      </div>
    </main>
  );
}
