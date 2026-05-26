import type { BenchmarkRun } from "./types";
import {
  COMPARE_PANELS,
  providerDisplayName,
  type ComparePanelId,
} from "./provider-visibility";

export {
  COMPARE_PANEL_IDS,
  COMPARE_PANELS,
  PUBLIC_COMPARE_PANEL_IDS,
  PUBLIC_COMPARE_PANELS,
  VISIBLE_COMPARE_PANELS,
  type ComparePanelId,
} from "./provider-visibility";

type MetricDirection = "higher" | "lower" | "informational";

type ScoredMetricKey = keyof Pick<
  BenchmarkRun,
  | "latencyMs"
  | "avgRelevance"
  | "avgFreshness"
  | "avgSourceAuthority"
  | "avgSignalDensity"
  | "avgSeoGeoPollutionRisk"
  | "avgCitationReadiness"
  | "avgDeduplication"
  | "avgCompositeScore"
>;

export type MetricKey =
  | ScoredMetricKey
  | "rawResultCount"
  | "keptCount"
  | "removedCount";

const METRIC_LABELS: Record<MetricKey, string> = {
  latencyMs: "Latency",
  rawResultCount: "Raw results",
  keptCount: "Kept evidence",
  removedCount: "Removed results",
  avgRelevance: "Relevance",
  avgFreshness: "Freshness",
  avgSourceAuthority: "Source authority",
  avgSignalDensity: "Signal density",
  avgSeoGeoPollutionRisk: "SEO/GEO pollution risk",
  avgCitationReadiness: "Citation readiness",
  avgDeduplication: "Deduplication",
  avgCompositeScore: "Composite score",
};

export function metricLabel(metric: MetricKey): string {
  return METRIC_LABELS[metric];
}

const METRICS: { key: MetricKey; direction: MetricDirection }[] = [
  { key: "latencyMs", direction: "lower" },
  { key: "rawResultCount", direction: "informational" },
  { key: "keptCount", direction: "informational" },
  { key: "removedCount", direction: "informational" },
  { key: "avgRelevance", direction: "higher" },
  { key: "avgFreshness", direction: "higher" },
  { key: "avgSourceAuthority", direction: "higher" },
  { key: "avgSignalDensity", direction: "higher" },
  { key: "avgSeoGeoPollutionRisk", direction: "lower" },
  { key: "avgCitationReadiness", direction: "higher" },
  { key: "avgDeduplication", direction: "higher" },
  { key: "avgCompositeScore", direction: "higher" },
];

export interface SelectedBenchmarkRun {
  panelId: ComparePanelId;
  run: BenchmarkRun;
}

export type MetricWinner = ComparePanelId[] | "tie" | null;

export interface MultiComparisonRow {
  metric: MetricKey;
  values: Partial<Record<ComparePanelId, string>>;
  winner: MetricWinner;
  winnerLabel: string;
}

export interface ProviderRanking {
  provider: ComparePanelId;
  totalWins: number;
  bestMetrics: MetricKey[];
  weakMetrics: MetricKey[];
}

export interface ComparisonSummary {
  query: string;
  providersCompared: ComparePanelId[];
  winnerByMetric: Record<string, ComparePanelId | "tie" | null>;
  providerWins: Partial<Record<ComparePanelId, number>>;
  warnings: string[];
  createdAt: string;
}

export interface MultiBenchmarkComparison {
  runs: SelectedBenchmarkRun[];
  rows: MultiComparisonRow[];
  rankings: ProviderRanking[];
  summary: ComparisonSummary;
  warnings: string[];
}

function metricValue(run: BenchmarkRun, key: MetricKey): number {
  return run[key];
}

function winnersForMetric(
  runs: SelectedBenchmarkRun[],
  key: MetricKey,
  direction: MetricDirection
): MetricWinner {
  if (direction === "informational") return null;

  const entries = runs.map((r) => ({
    panelId: r.panelId,
    value: metricValue(r.run, key),
  }));

  const best =
    direction === "higher"
      ? Math.max(...entries.map((e) => e.value))
      : Math.min(...entries.map((e) => e.value));

  const bestPanels = entries
    .filter((e) => e.value === best)
    .map((e) => e.panelId);

  if (bestPanels.length === entries.length) return "tie";
  if (bestPanels.length > 1) return bestPanels;
  return [bestPanels[0]!];
}

function weakPanelsForMetric(
  runs: SelectedBenchmarkRun[],
  key: MetricKey,
  direction: MetricDirection
): ComparePanelId[] {
  if (direction === "informational") return [];

  const entries = runs.map((r) => ({
    panelId: r.panelId,
    value: metricValue(r.run, key),
  }));

  const worst =
    direction === "higher"
      ? Math.min(...entries.map((e) => e.value))
      : Math.max(...entries.map((e) => e.value));

  return entries.filter((e) => e.value === worst).map((e) => e.panelId);
}

function winnerLabel(winner: MetricWinner): string {
  if (winner === null) return "—";
  if (winner === "tie") return "Tie";
  if (winner.length === 1) return providerDisplayName(winner[0]!);
  return "Tie";
}

function winnerByMetricRecord(
  rows: MultiComparisonRow[]
): Record<string, ComparePanelId | "tie" | null> {
  const out: Record<string, ComparePanelId | "tie" | null> = {};
  for (const row of rows) {
    if (row.winner === null) {
      out[row.metric] = null;
    } else if (row.winner === "tie" || row.winner.length > 1) {
      out[row.metric] = "tie";
    } else {
      out[row.metric] = row.winner[0]!;
    }
  }
  return out;
}

export function buildMultiBenchmarkComparison(
  runs: SelectedBenchmarkRun[],
  warnings: string[] = []
): MultiBenchmarkComparison {
  const providerIds = runs.map((r) => r.panelId);
  const queries = [...new Set(runs.map((r) => r.run.query))];
  const allWarnings = [...warnings];
  if (queries.length > 1) {
    allWarnings.push(
      "Warning: These runs use different queries. Comparison may be invalid."
    );
  }

  const rows: MultiComparisonRow[] = METRICS.map(({ key, direction }) => {
    const values: Partial<Record<ComparePanelId, string>> = {};
    for (const { panelId, run } of runs) {
      values[panelId] = String(metricValue(run, key));
    }
    const winner = winnersForMetric(runs, key, direction);
    return {
      metric: key,
      values,
      winner,
      winnerLabel: winnerLabel(winner),
    };
  });

  const providerWins: Partial<Record<ComparePanelId, number>> = {};
  for (const id of providerIds) {
    providerWins[id] = 0;
  }
  for (const row of rows) {
    if (row.winner === null || row.winner === "tie") continue;
    if (row.winner.length === 1) {
      providerWins[row.winner[0]!] = (providerWins[row.winner[0]!] ?? 0) + 1;
    }
  }

  const rankings: ProviderRanking[] = providerIds.map((provider) => {
    const bestMetrics: MetricKey[] = [];
    const weakMetrics: MetricKey[] = [];

    for (const { key, direction } of METRICS) {
      if (direction === "informational") continue;
      const w = winnersForMetric(runs, key, direction);
      if (w !== null && w !== "tie" && w.length === 1 && w[0] === provider) {
        bestMetrics.push(key);
      }
      const weak = weakPanelsForMetric(runs, key, direction);
      if (weak.includes(provider)) {
        weakMetrics.push(key);
      }
    }

    return {
      provider,
      totalWins: providerWins[provider] ?? 0,
      bestMetrics,
      weakMetrics,
    };
  });

  rankings.sort((a, b) => b.totalWins - a.totalWins);

  const summary: ComparisonSummary = {
    query: queries[0] ?? "",
    providersCompared: providerIds,
    winnerByMetric: winnerByMetricRecord(rows),
    providerWins,
    warnings: allWarnings,
    createdAt: new Date().toISOString(),
  };

  return {
    runs,
    rows,
    rankings,
    summary,
    warnings: allWarnings,
  };
}

export function panelProviderMismatch(
  panelId: ComparePanelId,
  run: BenchmarkRun
): boolean {
  return run.provider.trim().toLowerCase() !== panelId.toLowerCase();
}
