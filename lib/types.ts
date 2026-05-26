export type ProviderId =
  | "mock"
  | "brave"
  | "serper"
  | "tavily"
  | "exa";

export interface SearchResult {
  id: string;
  title: string;
  url: string;
  snippet: string;
  publishedAt?: string;
}

export interface DimensionScores {
  relevance: number;
  freshness: number;
  sourceAuthority: number;
  signalDensity: number;
  seoGeoPollutionRisk: number;
  citationReadiness: number;
  deduplication: number;
  latency: number;
}

export interface AnalyzedResult {
  result: SearchResult;
  dimensions: DimensionScores;
  composite: number;
  reasons: string[];
}

export interface RemovedAnalyzedResult extends AnalyzedResult {
  removalReasons: string[];
}

export interface AnalyzeRequestBody {
  query: string;
  provider: ProviderId;
}

export interface StructuredEvidence {
  query: string;
  items: Array<{
    title: string;
    url: string;
    snippet: string;
    publishedAt?: string;
    dimensions: DimensionScores;
    rationale: string[];
  }>;
}

export interface AnalyzeSummary {
  rawCount: number;
  keptCount: number;
  removedCount: number;
  compositeThreshold: number;
  structuredEvidence: StructuredEvidence;
  notes: string[];
  /** Measured round-trip latency for live provider search (e.g. Brave API). */
  searchLatencyMs?: number;
}

export interface AnalyzeResponse {
  query: string;
  provider: string;
  rawResults: SearchResult[];
  keptResults: AnalyzedResult[];
  removedResults: RemovedAnalyzedResult[];
  summary: AnalyzeSummary;
}

export interface PresetQuery {
  id: string;
  label: string;
  query: string;
}

export interface BenchmarkRun {
  query: string;
  provider: string;
  timestamp: string;
  latencyMs: number;
  rawResultCount: number;
  keptCount: number;
  removedCount: number;
  avgRelevance: number;
  avgFreshness: number;
  avgSourceAuthority: number;
  avgSignalDensity: number;
  avgSeoGeoPollutionRisk: number;
  avgCitationReadiness: number;
  avgDeduplication: number;
  avgCompositeScore: number;
}
