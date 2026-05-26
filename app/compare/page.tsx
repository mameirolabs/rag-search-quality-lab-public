import type { Metadata } from "next";
import { CompareClient } from "./CompareClient";

export const metadata: Metadata = {
  title: "Compare",
};

export default function ComparePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Compare runs
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Paste <span className="font-mono">Benchmark Run JSON</span> from Lab into any 2–5
        provider panels (Brave, Serper, Tavily, Exa). The table columns match your
        selection only—heuristic comparison, not certified benchmark conclusions.
      </p>
      <div className="mt-10">
        <CompareClient />
      </div>
    </main>
  );
}
