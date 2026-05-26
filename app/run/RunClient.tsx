"use client";

import { useMemo, useState } from "react";
import presetQueries from "@/data/queries.json";
import { buildBenchmarkRun } from "@/lib/benchmark-run";
import {
  buildMultiBenchmarkComparison,
  metricLabel,
  type MetricKey,
  type MetricWinner,
  type MultiBenchmarkComparison,
  type SelectedBenchmarkRun,
} from "@/lib/compare-benchmark-runs";
import {
  VISIBLE_COMPARE_PANELS,
  type ComparePanelId,
} from "@/lib/provider-visibility";
import type { AnalyzeResponse, BenchmarkRun, PresetQuery } from "@/lib/types";

const presets = presetQueries as PresetQuery[];
const RUN_PROVIDERS = VISIBLE_COMPARE_PANELS;
const MIN_PROVIDERS = 2;
const MAX_PROVIDERS = 5;

type ProviderStatus = "pending" | "running" | "success" | "error";

interface ProviderRunState {
  status: ProviderStatus;
  benchmarkRun: BenchmarkRun | null;
  benchmarkJson: string;
  error: string | null;
  copyStatus: "idle" | "copied" | "failed";
}

type RunStates = Record<ComparePanelId, ProviderRunState>;

function createProviderState(status: ProviderStatus = "pending"): ProviderRunState {
  return {
    status,
    benchmarkRun: null,
    benchmarkJson: "",
    error: null,
    copyStatus: "idle",
  };
}

function createRunStates(): RunStates {
  return RUN_PROVIDERS.reduce((acc, { id }) => {
    acc[id] = createProviderState();
    return acc;
  }, {} as RunStates);
}

function providerLabel(id: ComparePanelId): string {
  return RUN_PROVIDERS.find((p) => p.id === id)?.label ?? id;
}

function statusBadge(status: ProviderStatus): { label: string; className: string } {
  switch (status) {
    case "running":
      return {
        label: "Running",
        className: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300",
      };
    case "success":
      return {
        label: "Success",
        className:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
      };
    case "error":
      return {
        label: "Error",
        className: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300",
      };
    default:
      return {
        label: "Pending",
        className: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
      };
  }
}

function winnerCellClass(winner: MetricWinner, panelId: ComparePanelId): string {
  if (winner === null) return "";
  if (winner === "tie") {
    return "bg-amber-50/80 dark:bg-amber-950/30";
  }
  if (winner.includes(panelId)) {
    return winner.length === 1
      ? "bg-emerald-50/90 font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
      : "bg-amber-50/80 dark:bg-amber-950/30";
  }
  return "";
}

function displayWinnerLabel(winner: MetricWinner): string {
  if (winner === null) return "—";
  if (winner === "tie" || winner.length > 1) return "Tie";
  return providerLabel(winner[0]);
}

function metricListLabel(metrics: MetricKey[]): string {
  return metrics.length > 0 ? metrics.map(metricLabel).join(", ") : "—";
}

export function RunClient() {
  const [query, setQuery] = useState(presets[0]?.query ?? "");
  const [presetId, setPresetId] = useState(presets[0]?.id ?? "");
  const [selectedProviders, setSelectedProviders] = useState<ComparePanelId[]>([
    "brave",
    "serper",
  ]);
  const [runStates, setRunStates] = useState<RunStates>(createRunStates);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<MultiBenchmarkComparison | null>(null);
  const [summaryCopyStatus, setSummaryCopyStatus] = useState<
    "idle" | "copied" | "failed"
  >("idle");

  const selectedCount = selectedProviders.length;
  const canRun =
    !running &&
    query.trim().length > 0 &&
    selectedCount >= MIN_PROVIDERS &&
    selectedCount <= MAX_PROVIDERS;

  const summaryJson = useMemo(() => {
    if (!comparison) return "";
    return JSON.stringify(comparison.summary, null, 2);
  }, [comparison]);

  function onPresetChange(id: string) {
    setPresetId(id);
    const p = presets.find((x) => x.id === id);
    if (p) setQuery(p.query);
  }

  function toggleProvider(id: ComparePanelId) {
    setSelectedProviders((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_PROVIDERS) return prev;
      return [...prev, id];
    });
    setComparison(null);
    setSummaryCopyStatus("idle");
  }

  async function runSelectedProviders() {
    if (!canRun) return;

    setRunning(true);
    setError(null);
    setComparison(null);
    setSummaryCopyStatus("idle");
    setRunStates((prev) => {
      const next = { ...prev };
      for (const { id } of RUN_PROVIDERS) {
        next[id] = selectedProviders.includes(id)
          ? createProviderState("pending")
          : createProviderState();
      }
      return next;
    });

    const successful: SelectedBenchmarkRun[] = [];

    for (const panelId of selectedProviders) {
      setRunStates((prev) => ({
        ...prev,
        [panelId]: createProviderState("running"),
      }));

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, provider: panelId }),
        });
        const json = (await res.json()) as AnalyzeResponse & { error?: string };
        if (!res.ok) {
          throw new Error(json.error ?? `HTTP ${res.status}`);
        }

        const benchmarkRun = buildBenchmarkRun(json, new Date().toISOString());
        const benchmarkJson = JSON.stringify(benchmarkRun, null, 2);
        successful.push({ panelId, run: benchmarkRun });
        setRunStates((prev) => ({
          ...prev,
          [panelId]: {
            status: "success",
            benchmarkRun,
            benchmarkJson,
            error: null,
            copyStatus: "idle",
          },
        }));
      } catch (e) {
        setRunStates((prev) => ({
          ...prev,
          [panelId]: {
            status: "error",
            benchmarkRun: null,
            benchmarkJson: "",
            error: e instanceof Error ? e.message : "Request failed",
            copyStatus: "idle",
          },
        }));
      }
    }

    if (successful.length >= MIN_PROVIDERS) {
      setComparison(buildMultiBenchmarkComparison(successful));
    } else {
      setComparison(null);
      setError("At least 2 providers must succeed before a comparison can be shown.");
    }

    setRunning(false);
  }

  async function copyProviderJson(id: ComparePanelId) {
    const benchmarkJson = runStates[id].benchmarkJson;
    if (!benchmarkJson) return;
    try {
      await navigator.clipboard.writeText(benchmarkJson);
      setRunStates((prev) => ({
        ...prev,
        [id]: { ...prev[id], copyStatus: "copied" },
      }));
    } catch {
      setRunStates((prev) => ({
        ...prev,
        [id]: { ...prev[id], copyStatus: "failed" },
      }));
    }
  }

  async function copySummary() {
    if (!summaryJson) return;
    try {
      await navigator.clipboard.writeText(summaryJson);
      setSummaryCopyStatus("copied");
    } catch {
      setSummaryCopyStatus("failed");
    }
  }

  const providerColumns = comparison?.runs.map((r) => r.panelId) ?? [];

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Query
            </span>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={running}
              rows={3}
              className="mt-1 w-full resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Example query
            </span>
            <select
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value)}
              disabled={running}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <fieldset>
            <legend className="font-mono text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Providers
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {RUN_PROVIDERS.map(({ id, label }) => (
                <label
                  key={id}
                  className="flex items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 font-mono text-sm text-zinc-800 dark:border-zinc-800 dark:text-zinc-200"
                >
                  <input
                    type="checkbox"
                    checked={selectedProviders.includes(id)}
                    onChange={() => toggleProvider(id)}
                    disabled={
                      running ||
                      (!selectedProviders.includes(id) && selectedCount >= MAX_PROVIDERS)
                    }
                    className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void runSelectedProviders()}
            disabled={!canRun}
            className="rounded-md border border-zinc-900 bg-zinc-900 px-4 py-2 font-mono text-sm text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {running ? "Running…" : "Run selected providers"}
          </button>
          {selectedCount < MIN_PROVIDERS ? (
            <span className="font-mono text-xs text-zinc-500">
              Select at least 2 providers.
            </span>
          ) : null}
          {error ? (
            <span className="font-mono text-xs text-red-600 dark:text-red-400">{error}</span>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Provider status
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {RUN_PROVIDERS.map(({ id, label }) => {
            const state = runStates[id];
            const badge = statusBadge(state.status);
            const selected = selectedProviders.includes(id);
            return (
              <div
                key={id}
                className={`rounded-lg border p-4 ${
                  selected
                    ? "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/40"
                    : "border-zinc-100 bg-zinc-50/70 opacity-70 dark:border-zinc-900 dark:bg-zinc-950/20"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
                    {label}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${badge.className}`}
                  >
                    {selected ? badge.label : "Not selected"}
                  </span>
                </div>
                {state.error ? (
                  <p className="mt-3 font-mono text-xs text-red-600 dark:text-red-400">
                    {state.error}
                  </p>
                ) : state.benchmarkRun ? (
                  <dl className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    <div>
                      <dt className="uppercase text-zinc-500">Latency</dt>
                      <dd className="text-zinc-900 dark:text-zinc-100">
                        {state.benchmarkRun.latencyMs} ms
                      </dd>
                    </div>
                    <div>
                      <dt className="uppercase text-zinc-500">Composite</dt>
                      <dd className="text-zinc-900 dark:text-zinc-100">
                        {state.benchmarkRun.avgCompositeScore}
                      </dd>
                    </div>
                    <div>
                      <dt className="uppercase text-zinc-500">Raw</dt>
                      <dd className="text-zinc-900 dark:text-zinc-100">
                        {state.benchmarkRun.rawResultCount}
                      </dd>
                    </div>
                    <div>
                      <dt className="uppercase text-zinc-500">Kept</dt>
                      <dd className="text-zinc-900 dark:text-zinc-100">
                        {state.benchmarkRun.keptCount}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-500">
                    Waiting for this run.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyProviderJson(id)}
                    disabled={!state.benchmarkJson}
                    className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  >
                    Copy Benchmark Run JSON
                  </button>
                  {state.copyStatus === "copied" ? (
                    <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                      Copied.
                    </span>
                  ) : state.copyStatus === "failed" ? (
                    <span className="font-mono text-xs text-red-600 dark:text-red-400">
                      Copy failed.
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {comparison ? (
        <>
          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Comparison table
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Green = best for that metric; amber = tie. Latency and SEO/GEO pollution:
              lower is better.
            </p>
            <div className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full min-w-[32rem] border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-left dark:border-zinc-800 dark:bg-zinc-900/60">
                    <th className="px-3 py-2.5 font-medium uppercase tracking-wide text-zinc-500">
                      Metric
                    </th>
                    {providerColumns.map((id) => (
                      <th
                        key={id}
                        className="px-3 py-2.5 font-medium text-zinc-800 dark:text-zinc-200"
                      >
                        {providerLabel(id)}
                      </th>
                    ))}
                    <th className="px-3 py-2.5 font-medium text-zinc-800 dark:text-zinc-200">
                      Winner
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.rows.map((row) => (
                    <tr
                      key={row.metric}
                      className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/80"
                    >
                      <td className="px-3 py-2.5 text-zinc-500">
                        {metricLabel(row.metric)}
                      </td>
                      {providerColumns.map((id) => (
                        <td
                          key={id}
                          className={`px-3 py-2.5 text-zinc-900 dark:text-zinc-100 ${winnerCellClass(row.winner, id)}`}
                        >
                          {row.values[id] ?? "—"}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                        {displayWinnerLabel(row.winner)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Provider ranking
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Win counts from scored metrics only.
            </p>
            <ul className="mt-4 space-y-3">
              {comparison.rankings.map((rank) => (
                <li
                  key={rank.provider}
                  className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {providerLabel(rank.provider)}
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      {rank.totalWins} win{rank.totalWins === 1 ? "" : "s"}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    <span className="text-zinc-500">Best: </span>
                    {metricListLabel(rank.bestMetrics)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    <span className="text-zinc-500">Weak: </span>
                    {metricListLabel(rank.weakMetrics)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Comparison summary JSON
              </h2>
              <button
                type="button"
                onClick={() => void copySummary()}
                disabled={!summaryJson}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Copy comparison summary JSON
              </button>
            </div>
            {summaryCopyStatus === "copied" ? (
              <p className="mt-2 font-mono text-xs text-emerald-700 dark:text-emerald-400">
                Summary copied.
              </p>
            ) : summaryCopyStatus === "failed" ? (
              <p className="mt-2 font-mono text-xs text-red-600 dark:text-red-400">
                Copy failed.
              </p>
            ) : null}
            <pre className="mt-3 max-h-[24rem] overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-[11px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              {summaryJson}
            </pre>
          </section>
        </>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          Run selected providers. A comparison appears after at least 2 providers succeed.
        </p>
      )}
    </div>
  );
}
