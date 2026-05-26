import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
        Developer lab
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
        RAG Search Quality Lab
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Many RAG failures happen before generation: the model is asked to ground on web
        evidence that is already weak, duplicated, or structurally unsuitable for
        citations. This lab inspects a retrieval slice and separates likely-usable
        evidence from results that should not flow into context.
      </p>

      <section className="mt-10 space-y-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        <h2 className="font-mono text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Typical failure modes
        </h2>
        <ul className="list-inside list-disc space-y-2 marker:text-zinc-400">
          <li>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">Stale docs</span>{" "}
            — version drift, abandoned mirrors, outdated APIs still ranked highly.
          </li>
          <li>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              SEO / GEO-polluted pages
            </span>{" "}
            — thin listicles, affiliate templates, engagement bait instead of primary
            sources.
          </li>
          <li>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Duplicated results
            </span>{" "}
            — near-identical snippets across domains wasting context budget.
          </li>
          <li>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Low-signal content
            </span>{" "}
            — forum noise, generic intros, content farms with lexical filler.
          </li>
          <li>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Citation-unready sources
            </span>{" "}
            — unstable URLs, missing anchors, pages that cannot support verifiable
            claims.
          </li>
        </ul>
      </section>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href="/lab"
          className="inline-flex items-center justify-center rounded-md border border-zinc-900 bg-zinc-900 px-4 py-2 font-mono text-sm text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Open lab
        </Link>
        <Link
          href="/methodology"
          className="inline-flex items-center justify-center rounded-md border border-zinc-300 px-4 py-2 font-mono text-sm text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-900/60"
        >
          Read methodology
        </Link>
      </div>
    </main>
  );
}
