import { simulatedLatencyMs } from "./evaluators/score-result";
import type { AnalyzeResponse, BenchmarkRun, DimensionScores } from "./types";

function avgDimension(
  rows: Array<{ dimensions: DimensionScores; composite: number }>,
  pick: (d: DimensionScores) => number
): number {
  if (rows.length === 0) return 0;
  return Math.round(rows.reduce((s, r) => s + pick(r.dimensions), 0) / rows.length);
}

function resolveLatencyMs(data: AnalyzeResponse): number {
  if (data.summary.searchLatencyMs != null) {
    return data.summary.searchLatencyMs;
  }
  const all = [...data.keptResults, ...data.removedResults];
  if (all.length === 0) return 0;
  return Math.round(
    all.reduce((s, r) => s + simulatedLatencyMs(r.result.id), 0) / all.length
  );
}

export function buildBenchmarkRun(
  data: AnalyzeResponse,
  timestamp: string = new Date().toISOString()
): BenchmarkRun {
  const all = [...data.keptResults, ...data.removedResults];

  return {
    query: data.query,
    provider: data.provider,
    timestamp,
    latencyMs: resolveLatencyMs(data),
    rawResultCount: data.summary.rawCount,
    keptCount: data.summary.keptCount,
    removedCount: data.summary.removedCount,
    avgRelevance: avgDimension(all, (d) => d.relevance),
    avgFreshness: avgDimension(all, (d) => d.freshness),
    avgSourceAuthority: avgDimension(all, (d) => d.sourceAuthority),
    avgSignalDensity: avgDimension(all, (d) => d.signalDensity),
    avgSeoGeoPollutionRisk: avgDimension(all, (d) => d.seoGeoPollutionRisk),
    avgCitationReadiness: avgDimension(all, (d) => d.citationReadiness),
    avgDeduplication: avgDimension(all, (d) => d.deduplication),
    avgCompositeScore:
      all.length === 0
        ? 0
        : Math.round(all.reduce((s, r) => s + r.composite, 0) / all.length),
  };
}
