"use client";

import { useMemo, useState } from "react";
import presetQueries from "@/data/queries.json";
import { buildBenchmarkRun } from "@/lib/benchmark-run";
import { simulatedLatencyMs } from "@/lib/evaluators/score-result";
import { VISIBLE_PROVIDER_IDS } from "@/lib/provider-visibility";
import type {
  AnalyzeResponse,
  DimensionScores,
  PresetQuery,
  ProviderId,
} from "@/lib/types";

const presets = presetQueries as PresetQuery[];

function AnalysisSummary({ data }: { data: AnalyzeResponse }) {
  const all = [...data.keptResults, ...data.removedResults];
  const n = all.length;
  const avg = (pick: (d: DimensionScores) => number) =>
    n === 0 ? 0 : Math.round(all.reduce((s, r) => s + pick(r.dimensions), 0) / n);
  const avgSimulatedLatencyMs =
    n === 0 ? 0 : Math.round(all.reduce((s, r) => s + simulatedLatencyMs(r.result.id), 0) / n);
  const searchLatency =
    data.summary.searchLatencyMs != null
      ? `${data.summary.searchLatencyMs} ms`
      : n === 0
        ? "—"
        : `${avgSimulatedLatencyMs} ms (simulated per hit)`;

  const rows: [string, string][] = [
    ["Provider", data.provider],
    ["Query", data.query],
    ["Total raw results", String(data.summary.rawCount)],
    ["Kept evidence", String(data.summary.keptCount)],
    ["Removed results", String(data.summary.removedCount)],
    ["Avg relevance", n === 0 ? "—" : `${avg((d) => d.relevance)}/100`],
    ["Avg SEO/GEO pollution risk", n === 0 ? "—" : `${avg((d) => d.seoGeoPollutionRisk)}/100`],
    ["Avg citation readiness", n === 0 ? "—" : `${avg((d) => d.citationReadiness)}/100`],
    [
      data.summary.searchLatencyMs != null ? "Search latency" : "Simulated latency",
      searchLatency,
    ],
  ];

  return (
    <section>
      <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
        Summary
      </h2>
      <dl className="mt-3 grid gap-px overflow-hidden rounded-lg border border-zinc-200 bg-zinc-200 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-0.5 bg-white px-3 py-2.5 dark:bg-zinc-950/60"
          >
            <dt className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-500">
              {label}
            </dt>
            <dd className="break-words text-sm text-zinc-900 dark:text-zinc-100">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DimensionTable({ d }: { d: DimensionScores }) {
  const rows = [
    ["relevance", d.relevance],
    ["freshness", d.freshness],
    ["sourceAuthority", d.sourceAuthority],
    ["signalDensity", d.signalDensity],
    ["seoGeoPollutionRisk", d.seoGeoPollutionRisk],
    ["citationReadiness", d.citationReadiness],
    ["deduplication", d.deduplication],
    ["latency", d.latency],
  ] as const;
  return (
    <table className="mt-2 w-full border-collapse font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-t border-zinc-100 dark:border-zinc-800">
            <td className="py-1 pr-2 text-zinc-500 dark:text-zinc-500">{k}</td>
            <td className="py-1 text-right text-zinc-800 dark:text-zinc-200">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LabClient() {
  const [query, setQuery] = useState(presets[0]?.query ?? "");
  const [provider, setProvider] = useState<ProviderId>("mock");
  const [presetId, setPresetId] = useState(presets[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [benchmarkTimestamp, setBenchmarkTimestamp] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  const evidenceJson = useMemo(() => {
    if (!data) return "";
    return JSON.stringify(data.summary.structuredEvidence, null, 2);
  }, [data]);

  const benchmarkRun = useMemo(() => {
    if (!data || !benchmarkTimestamp) return null;
    return buildBenchmarkRun(data, benchmarkTimestamp);
  }, [data, benchmarkTimestamp]);

  const benchmarkJson = useMemo(() => {
    if (!benchmarkRun) return "";
    return JSON.stringify(benchmarkRun, null, 2);
  }, [benchmarkRun]);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, provider }),
      });
      const json = (await res.json()) as AnalyzeResponse & { error?: string };
      if (!res.ok) {
        setData(null);
        setBenchmarkTimestamp(null);
        setError(json.error ?? `HTTP ${res.status}`);
        return;
      }
      setData(json);
      setBenchmarkTimestamp(new Date().toISOString());
      setCopyStatus("idle");
    } catch (e) {
      setData(null);
      setBenchmarkTimestamp(null);
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  async function copyBenchmarkJson() {
    if (!benchmarkJson) return;
    try {
      await navigator.clipboard.writeText(benchmarkJson);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  function onPresetChange(id: string) {
    setPresetId(id);
    const p = presets.find((x) => x.id === id);
    if (p) setQuery(p.query);
  }

  return (
    <div className="space-y-10">
      <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Query
            </span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={3}
              className="mt-1 w-full resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Provider
            </span>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderId)}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              {VISIBLE_PROVIDER_IDS.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Example query
            </span>
            <select
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void run()}
            disabled={loading || !query.trim()}
            className="rounded-md border border-zinc-900 bg-zinc-900 px-4 py-2 font-mono text-sm text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Running…" : "Run analysis"}
          </button>
          {error ? (
            <span className="font-mono text-xs text-red-600 dark:text-red-400">{error}</span>
          ) : null}
        </div>
      </section>

      {data ? (
        <>
          <AnalysisSummary data={data} />

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Raw search results
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              {data.summary.rawCount} hits from provider{" "}
              <span className="font-mono">{data.provider}</span>
            </p>
            <ul className="mt-4 space-y-3">
              {data.rawResults.map((r) => (
                <li
                  key={r.id}
                  className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
                >
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{r.title}</p>
                  <p className="mt-1 font-mono text-xs text-emerald-700 dark:text-emerald-400">
                    {r.url}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {r.snippet}
                  </p>
                  {r.publishedAt ? (
                    <p className="mt-2 font-mono text-[11px] text-zinc-500">
                      published {r.publishedAt}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Kept evidence
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              {data.summary.keptCount} retained · composite threshold{" "}
              {data.summary.compositeThreshold}
            </p>
            {data.keptResults.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">No rows kept.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {data.keptResults.map((row) => (
                  <li
                    key={row.result.id}
                    className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {row.result.title}
                      </p>
                      <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        composite {row.composite}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-emerald-800 dark:text-emerald-400">
                      {row.result.url}
                    </p>
                    <DimensionTable d={row.dimensions} />
                    <p className="mt-3 font-mono text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                      Reasons
                    </p>
                    <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                      {row.reasons.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Removed results
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              {data.summary.removedCount} filtered
            </p>
            <ul className="mt-4 space-y-4">
              {data.removedResults.map((row) => (
                <li
                  key={row.result.id}
                  className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {row.result.title}
                    </p>
                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      composite {row.composite}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-500">{row.result.url}</p>
                  <DimensionTable d={row.dimensions} />
                  <p className="mt-3 font-mono text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Removal reasons
                  </p>
                  <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                    {row.removalReasons.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                  <p className="mt-3 font-mono text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                    Score notes
                  </p>
                  <ul className="mt-1 list-inside list-disc space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {row.reasons.slice(0, 4).map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                    {row.reasons.length > 4 ? (
                      <li className="list-none text-zinc-500">…</li>
                    ) : null}
                  </ul>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Structured evidence JSON
            </h2>
            <pre className="mt-3 max-h-[28rem] overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-[11px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              {evidenceJson}
            </pre>
            <ul className="mt-3 space-y-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-500">
              {data.summary.notes.map((n, i) => (
                <li key={i}>— {n}</li>
              ))}
            </ul>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Benchmark Run JSON
              </h2>
              <button
                type="button"
                onClick={() => void copyBenchmarkJson()}
                disabled={!benchmarkJson}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Copy benchmark JSON
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Compact run summary for export or comparison. Heuristic scores only—not certified
              benchmark conclusions.
            </p>
            {copyStatus === "copied" ? (
              <p className="mt-2 font-mono text-xs text-emerald-700 dark:text-emerald-400">
                Copied to clipboard.
              </p>
            ) : copyStatus === "failed" ? (
              <p className="mt-2 font-mono text-xs text-red-600 dark:text-red-400">
                Copy failed. Select the JSON below and copy manually.
              </p>
            ) : null}
            <pre className="mt-3 max-h-[28rem] overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-[11px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              {benchmarkJson}
            </pre>
          </section>
        </>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          Run an analysis to populate raw hits, evidence, removals, and JSON exports.
        </p>
      )}
    </div>
  );
}
