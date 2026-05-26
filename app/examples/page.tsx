import Link from "next/link";
import type { Metadata } from "next";
import presetQueries from "@/data/queries.json";
import type { PresetQuery } from "@/lib/types";

export const metadata: Metadata = {
  title: "Examples",
};

const queries = presetQueries as PresetQuery[];

export default function ExamplesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Preset test queries
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Ten starting points for evaluating retrieval quality: versioned APIs, security,
        niche tooling, ops, policy, SEO-heavy head terms, fast-moving benchmarks,
        citation-heavy domains, programming Q&A, and ambiguous entities.
      </p>

      <ol className="mt-10 space-y-4">
        {queries.map((q, i) => (
          <li
            key={q.id}
            className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {String(i + 1).padStart(2, "0")} · {q.id}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wide text-zinc-400">
                {q.label}
              </span>
            </div>
            <p className="mt-2 font-mono text-sm text-zinc-900 dark:text-zinc-100">
              {q.query}
            </p>
          </li>
        ))}
      </ol>

      <p className="mt-10 text-sm text-zinc-600 dark:text-zinc-400">
        Run any of these in the{" "}
        <Link href="/lab" className="font-mono underline decoration-zinc-400 underline-offset-2">
          lab
        </Link>{" "}
        via the example dropdown.
      </p>
    </main>
  );
}
