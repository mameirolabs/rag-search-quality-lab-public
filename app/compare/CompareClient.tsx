"use client";

import { useMemo, useState } from "react";
import {
  buildMultiBenchmarkComparison,
  COMPARE_PANELS,
  metricLabel,
  panelProviderMismatch,
  type MetricWinner,
  type MultiBenchmarkComparison,
  type MetricKey,
} from "@/lib/compare-benchmark-runs";
import {
  VISIBLE_COMPARE_PANELS,
  type ComparePanelId,
} from "@/lib/provider-visibility";
import { parseBenchmarkRunJson } from "@/lib/parse-benchmark-run";
import type { BenchmarkRun } from "@/lib/types";

type PanelInputs = Record<ComparePanelId, string>;
type PanelStatus = "empty" | "valid" | "invalid";

function createEmptyInputs(): PanelInputs {
  const inputs = {} as PanelInputs;
  for (const { id } of VISIBLE_COMPARE_PANELS) {
    inputs[id] = "";
  }
  return inputs;
}

function winnerCellClass(
  winner: MetricWinner,
  panelId: ComparePanelId
): string {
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

function statusBadge(status: PanelStatus): { label: string; className: string } {
  switch (status) {
    case "valid":
      return {
        label: "Valid",
        className:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
      };
    case "invalid":
      return {
        label: "Invalid",
        className: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300",
      };
    default:
      return {
        label: "Empty",
        className: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
      };
  }
}

function panelLabel(id: ComparePanelId): string {
  return COMPARE_PANELS.find((p) => p.id === id)?.label ?? id;
}

function metricListLabel(metrics: MetricKey[]): string {
  return metrics.length > 0 ? metrics.map(metricLabel).join(", ") : "—";
}

export function CompareClient() {
  const [inputs, setInputs] = useState<PanelInputs>(createEmptyInputs);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<MultiBenchmarkComparison | null>(
    null
  );
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  const panelStatuses = useMemo(() => {
    const statuses = {} as Record<ComparePanelId, PanelStatus>;
    for (const { id } of VISIBLE_COMPARE_PANELS) {
      const text = inputs[id].trim();
      if (!text) {
        statuses[id] = "empty";
        continue;
      }
      const parsed = parseBenchmarkRunJson(text, panelLabel(id));
      statuses[id] = parsed.ok ? "valid" : "invalid";
    }
    return statuses;
  }, [inputs]);

  const validCount = useMemo(
    () => VISIBLE_COMPARE_PANELS.filter((p) => panelStatuses[p.id] === "valid").length,
    [panelStatuses]
  );

  const summaryJson = useMemo(() => {
    if (!comparison) return "";
    return JSON.stringify(comparison.summary, null, 2);
  }, [comparison]);

  function setPanel(id: ComparePanelId, value: string) {
    setInputs((prev) => ({ ...prev, [id]: value }));
    setComparison(null);
    setCopyStatus("idle");
  }

  function clearPanel(id: ComparePanelId) {
    setPanel(id, "");
  }

  function clearAll() {
    setInputs(createEmptyInputs());
    setComparison(null);
    setError(null);
    setCopyStatus("idle");
  }

  function compare() {
    setError(null);
    setCopyStatus("idle");

    const errors: string[] = [];
    const selected: { panelId: ComparePanelId; run: BenchmarkRun }[] = [];
    const warnings: string[] = [];

    for (const { id, label } of VISIBLE_COMPARE_PANELS) {
      const text = inputs[id].trim();
      if (!text) continue;

      const parsed = parseBenchmarkRunJson(text, label);
      if (!parsed.ok) {
        errors.push(parsed.error);
        continue;
      }

      if (panelProviderMismatch(id, parsed.run)) {
        warnings.push(
          `${label}: pasted JSON has "provider": "${parsed.run.provider}" but this panel expects "${id}".`
        );
      }

      selected.push({ panelId: id, run: parsed.run });
    }

    if (errors.length > 0) {
      setComparison(null);
      setError(errors.join(" "));
      return;
    }

    if (selected.length < 2) {
      setComparison(null);
      setError("Provide at least 2 valid Benchmark Run JSON inputs to compare.");
      return;
    }

    setComparison(buildMultiBenchmarkComparison(selected, warnings));
  }

  async function copySummary() {
    if (!summaryJson) return;
    try {
      await navigator.clipboard.writeText(summaryJson);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  const textareaClass =
    "mt-1 w-full resize-y rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

  const providerColumns = comparison?.runs.map((r) => r.panelId) ?? [];

  return (
    <div className="space-y-8">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Heuristic comparison of pasted Lab exports—not certified benchmark conclusions.
        Paste into any 2–5 provider panels, then compare.
      </p>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {VISIBLE_COMPARE_PANELS.map(({ id, label }) => {
          const badge = statusBadge(panelStatuses[id]);
          return (
            <div
              key={id}
              className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
                  {label} JSON
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
              <textarea
                value={inputs[id]}
                onChange={(e) => setPanel(id, e.target.value)}
                rows={8}
                placeholder={`Paste Benchmark Run JSON for ${label}`}
                className={textareaClass}
              />
              <button
                type="button"
                onClick={() => clearPanel(id)}
                disabled={!inputs[id].trim()}
                className="mt-2 font-mono text-[11px] text-zinc-500 hover:text-zinc-800 disabled:opacity-40 dark:hover:text-zinc-300"
              >
                Clear
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={compare}
          disabled={validCount < 2}
          className="rounded-md border border-zinc-900 bg-zinc-900 px-4 py-2 font-mono text-sm text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Compare Selected Providers
        </button>
        <button
          type="button"
          onClick={clearAll}
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 font-mono text-sm text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          Clear All
        </button>
        <button
          type="button"
          onClick={() => void copySummary()}
          disabled={!comparison}
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 font-mono text-sm text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          Copy comparison summary JSON
        </button>
        {validCount < 2 ? (
          <span className="font-mono text-xs text-zinc-500">
            {validCount === 0
              ? "Paste 2+ valid runs to enable compare."
              : "1 valid run — need at least 2."}
          </span>
        ) : null}
        {error ? (
          <span className="font-mono text-xs text-red-600 dark:text-red-400">{error}</span>
        ) : null}
        {copyStatus === "copied" ? (
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
            Summary copied.
          </span>
        ) : copyStatus === "failed" ? (
          <span className="font-mono text-xs text-red-600 dark:text-red-400">
            Copy failed.
          </span>
        ) : null}
      </div>

      {comparison ? (
        <>
          {comparison.warnings.length > 0 ? (
            <ul className="space-y-1 rounded-lg border border-amber-200 bg-amber-50/60 p-4 font-mono text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              {comparison.warnings.map((w, i) => (
                <li key={i}>— {w}</li>
              ))}
            </ul>
          ) : null}

          <section>
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Comparison table
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Green = best for that metric; amber = tie. Latency and SEO/GEO pollution: lower is
              better.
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
                        className="px-3 py-2.5 font-medium capitalize text-zinc-800 dark:text-zinc-200"
                      >
                        {panelLabel(id)}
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
                        {row.winnerLabel}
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
              Win counts from scored metrics only (informational counts excluded).
            </p>
            <ul className="mt-4 space-y-3">
              {comparison.rankings.map((rank) => (
                <li
                  key={rank.provider}
                  className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950/40"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-sm font-medium capitalize text-zinc-900 dark:text-zinc-100">
                      {panelLabel(rank.provider)}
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
            <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Comparison summary JSON
            </h2>
            <pre className="mt-3 max-h-[24rem] overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-[11px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              {summaryJson}
            </pre>
          </section>
        </>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          Paste Benchmark Run JSON into 2 or more provider panels, then click Compare Selected
          Providers.
        </p>
      )}
    </div>
  );
}
