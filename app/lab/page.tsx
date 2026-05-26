import type { Metadata } from "next";
import { LabClient } from "./LabClient";

export const metadata: Metadata = {
  title: "Lab",
};

export default function LabPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Lab
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        POST <span className="font-mono text-zinc-800 dark:text-zinc-200">/api/analyze</span>{" "}
        with <span className="font-mono">provider: &quot;mock&quot;</span>,{" "}
        <span className="font-mono">&quot;brave&quot;</span>, or{" "}
        <span className="font-mono">&quot;serper&quot;</span>, or{" "}
        <span className="font-mono">&quot;tavily&quot;</span>, or{" "}
        <span className="font-mono">&quot;exa&quot;</span>. UI below mirrors the
        response shape: raw SERP-style rows, retained evidence with per-dimension
        notes, removals with explicit reasons, and a compact JSON artifact for tooling.
      </p>
      <div className="mt-10">
        <LabClient />
      </div>
    </main>
  );
}
