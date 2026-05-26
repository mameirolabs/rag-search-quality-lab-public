import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Methodology",
};

const dimensions = [
  {
    name: "Relevance",
    body: "Token overlap and topical alignment between the query and each candidate title/snippet. High scores indicate the hit is about the task, not a tangential keyword match.",
  },
  {
    name: "Freshness",
    body: "Recency of the page relative to today when a published date is present. Stale official docs can still be relevant; this dimension flags obvious time-decay risk.",
  },
  {
    name: "Source authority",
    body: "URL-class heuristics (documentation hosts, standards bodies, engineering blogs) versus forums, mirrors, and obvious content farms. Not a substitute for domain allowlists.",
  },
  {
    name: "Signal density",
    body: "Information per token in the snippet: lexical diversity, concrete nouns/verbs, and absence of filler. Low scores catch threads and boilerplate intros.",
  },
  {
    name: "SEO / GEO pollution risk",
    body: "Higher means worse: clickbait phrasing, affiliate patterns, listicle templates. These pages often rank well but add little verifiable evidence.",
  },
  {
    name: "Citation readiness",
    body: "Stable identifiers, section anchors, and copy-friendly excerpts suitable for footnotes or inline citations in a grounded answer.",
  },
  {
    name: "Deduplication",
    body: "Penalizes near-duplicate evidence so context budget is not spent on redundant URLs. In production this should use embeddings or shingle overlap.",
  },
  {
    name: "Latency",
    body: "End-to-end retrieval cost proxy. In this MVP it is simulated per hit; with a real provider it should reflect measured network and parsing time.",
  },
] as const;

export default function MethodologyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Scoring methodology
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Dimensions are scored 0–100 unless noted otherwise. The mock provider applies a
        fixed composite gate plus rule-based removals; numbers are for UI wiring and
        regression fixtures, not production claims.
      </p>

      <dl className="mt-10 space-y-8">
        {dimensions.map((d) => (
          <div key={d.name}>
            <dt className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {d.name}
            </dt>
            <dd className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {d.body}
            </dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
