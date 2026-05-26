import type { Metadata } from "next";
import { RunClient } from "./RunClient";

export const metadata: Metadata = {
  title: "Run",
};

export default function RunPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Run comparison
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Run one query through 2–5 providers, then compare the returned search results side by
        side. Provider API keys stay server-side through{" "}
        <span className="font-mono">/api/analyze</span>.
      </p>
      <div className="mt-10">
        <RunClient />
      </div>
    </main>
  );
}
