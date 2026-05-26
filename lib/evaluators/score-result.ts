import type {
  AnalyzedResult,
  DimensionScores,
  RemovedAnalyzedResult,
  SearchResult,
} from "../types";

const COMPOSITE_THRESHOLD = 52;

function daysSince(iso?: string): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return (Date.now() - t) / (1000 * 60 * 60 * 24);
}

function tokenOverlap(query: string, text: string): number {
  const q = new Set(
    query
      .toLowerCase()
      .split(/[^a-z0-9]+/i)
      .filter((w) => w.length > 2)
  );
  if (q.size === 0) return 0.35;
  const words = text.toLowerCase().split(/[^a-z0-9]+/i);
  let hit = 0;
  for (const w of words) {
    if (w.length > 2 && q.has(w)) hit++;
  }
  return Math.min(1, hit / Math.max(8, q.size * 2));
}

function seoPollutionSignals(title: string, snippet: string): number {
  const t = `${title} ${snippet}`.toLowerCase();
  let s = 0;
  if (/\b(click here|ultimate guide|top \d+|shock you|sponsored|affiliate)\b/.test(t))
    s += 35;
  if (/[!]{2,}/.test(t)) s += 15;
  if (/\b(best deals|buy now)\b/.test(t)) s += 20;
  return Math.min(100, s);
}

function authorityScore(url: string, title: string): number {
  const u = url.toLowerCase();
  let score = 42;
  if (u.includes("docs.") || u.includes("/reference") || u.includes("specs."))
    score += 28;
  if (u.includes("rfc") || u.includes("ietf")) score += 12;
  if (u.includes("eng.blog") || u.includes("engineering")) score += 10;
  if (u.includes("archive.") || u.includes("olddocs")) score -= 18;
  if (u.includes("affiliate") || u.includes("content-farm") || u.includes("mirror-farm"))
    score -= 22;
  if (u.includes("forum.")) score -= 8;
  if (/official|normative|changelog/i.test(title)) score += 8;
  return Math.max(0, Math.min(100, score));
}

function signalDensity(snippet: string): number {
  const len = snippet.length;
  if (len < 40) return 18;
  const unique = new Set(snippet.toLowerCase().split(/\s+/)).size;
  const ratio = unique / Math.max(1, snippet.split(/\s+/).length);
  const base = Math.min(100, 25 + ratio * 70 + Math.min(20, len / 40));
  if (/\b(idk|lol|bump)\b/i.test(snippet)) return Math.min(base, 28);
  return Math.round(base);
}

function citationReadiness(url: string, title: string, snippet: string): number {
  let s = 45;
  if (/https?:\/\//i.test(url) && url.length < 120) s += 8;
  if (/\b(section|rfc|anchor|normative|doi:|arxiv:)\b/i.test(`${title} ${snippet}`))
    s += 18;
  if (/number \d+ will shock/i.test(snippet)) s -= 25;
  if (snippet.split(/\./).length >= 3 && snippet.length > 160) s += 10;
  return Math.max(0, Math.min(100, s));
}

function freshnessScore(publishedAt?: string): number {
  const d = daysSince(publishedAt);
  if (d == null) return 55;
  if (d < 120) return 88;
  if (d < 365 * 2) return 62;
  if (d < 365 * 5) return 38;
  return 15;
}

function relevanceScore(query: string, title: string, snippet: string): number {
  const mix = 0.45 * tokenOverlap(query, title) + 0.55 * tokenOverlap(query, snippet);
  return Math.round(28 + mix * 72);
}

export function simulatedLatencyMs(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return 80 + (Math.abs(h) % 420);
}

function latencyScoreMsSimulated(id: string): { score: number; ms: number } {
  const ms = simulatedLatencyMs(id);
  const score = Math.max(0, Math.min(100, 100 - ms / 8));
  return { score, ms };
}

function dedupScore(snippet: string, isNearDup: boolean): number {
  if (isNearDup) return 22;
  if (/duplicate cluster|mirror-farm|content-farm/i.test(snippet)) return 30;
  return 78;
}

export function scoreSearchResult(
  query: string,
  result: SearchResult,
  ctx: { isNearDup: boolean }
): AnalyzedResult {
  const { score: latency, ms: latencyMs } = latencyScoreMsSimulated(result.id);
  const pollution = seoPollutionSignals(result.title, result.snippet);

  const dimensions: DimensionScores = {
    relevance: relevanceScore(query, result.title, result.snippet),
    freshness: freshnessScore(result.publishedAt),
    sourceAuthority: authorityScore(result.url, result.title),
    signalDensity: signalDensity(result.snippet),
    seoGeoPollutionRisk: pollution,
    citationReadiness: citationReadiness(result.url, result.title, result.snippet),
    deduplication: dedupScore(result.snippet, ctx.isNearDup),
    latency,
  };

  const pollutionPenalty = pollution * 0.35;
  const compositeRaw =
    dimensions.relevance * 0.22 +
    dimensions.freshness * 0.12 +
    dimensions.sourceAuthority * 0.18 +
    dimensions.signalDensity * 0.14 +
    (100 - dimensions.seoGeoPollutionRisk) * 0.12 +
    dimensions.citationReadiness * 0.1 +
    dimensions.deduplication * 0.08 +
    dimensions.latency * 0.04;

  const composite = Math.round(compositeRaw - pollutionPenalty * 0.08);

  const reasons: string[] = [];
  reasons.push(
    `Relevance ${dimensions.relevance}/100 from token overlap with the query (title + snippet).`
  );
  reasons.push(
    `Freshness ${dimensions.freshness}/100 using published date ${result.publishedAt ?? "unknown"} vs today.`
  );
  reasons.push(
    `Source authority ${dimensions.sourceAuthority}/100 from URL class heuristics (docs/spec vs forum/farm).`
  );
  reasons.push(
    `Signal density ${dimensions.signalDensity}/100 from snippet length and lexical diversity.`
  );
  reasons.push(
    `SEO/GEO pollution risk ${dimensions.seoGeoPollutionRisk}/100 (higher is worse) from clickbait/affiliate patterns.`
  );
  reasons.push(
    `Citation readiness ${dimensions.citationReadiness}/100 from stable URL shape and cite-friendly cues.`
  );
  reasons.push(
    `Deduplication ${dimensions.deduplication}/100 (penalized when near-duplicate of another mock hit).`
  );
  reasons.push(`Latency dimension ${dimensions.latency}/100 from simulated retrieval ${latencyMs} ms.`);

  return {
    result,
    dimensions,
    composite,
    reasons,
  };
}

export function markNearDuplicates(results: SearchResult[]): Set<string> {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const bySnippet = new Map<string, string[]>();
  for (const r of results) {
    const key = norm(r.snippet).slice(0, 140);
    const list = bySnippet.get(key) ?? [];
    list.push(r.id);
    bySnippet.set(key, list);
  }

  const dup = new Set<string>();
  for (const ids of bySnippet.values()) {
    if (ids.length > 1) ids.forEach((id) => dup.add(id));
  }

  const titleDup = new Map<string, string[]>();
  for (const r of results) {
    if (/duplicate cluster|summary-of-same-topic/i.test(r.url + r.title)) {
      const k = "cluster-dup";
      const list = titleDup.get(k) ?? [];
      list.push(r.id);
      titleDup.set(k, list);
    }
  }
  for (const ids of titleDup.values()) {
    if (ids.length > 1) ids.forEach((id) => dup.add(id));
  }

  return dup;
}

export function partitionAnalyzed(
  query: string,
  results: SearchResult[]
): { kept: AnalyzedResult[]; removed: RemovedAnalyzedResult[] } {
  const nearDupIds = markNearDuplicates(results);

  const scored = results.map((r) =>
    scoreSearchResult(query, r, { isNearDup: nearDupIds.has(r.id) })
  );

  const kept: AnalyzedResult[] = [];
  const removed: RemovedAnalyzedResult[] = [];

  for (const row of scored) {
    const removalReasons: string[] = [];
    if (row.composite < COMPOSITE_THRESHOLD) {
      removalReasons.push(
        `Composite ${row.composite} below threshold ${COMPOSITE_THRESHOLD} (mock gate; tune per provider).`
      );
    }
    if (row.dimensions.seoGeoPollutionRisk >= 55) {
      removalReasons.push("High SEO/GEO pollution risk relative to acceptable band.");
    }
    if (row.dimensions.deduplication < 40) {
      removalReasons.push("Low deduplication score: treated as redundant evidence.");
    }
    if (row.dimensions.signalDensity < 32) {
      removalReasons.push("Snippet signal density too low for reliable grounding.");
    }

    const remove =
      row.composite < COMPOSITE_THRESHOLD ||
      removalReasons.length >= 2 ||
      (row.dimensions.seoGeoPollutionRisk >= 70 && row.composite < 62);

    if (remove) {
      removed.push({ ...row, removalReasons: removalReasons.length ? removalReasons : [
        `Composite ${row.composite} did not pass mock retention rules.`,
      ] });
    } else {
      kept.push(row);
    }
  }

  kept.sort((a, b) => b.composite - a.composite);
  removed.sort((a, b) => a.composite - b.composite);

  return { kept, removed };
}

export { COMPOSITE_THRESHOLD };
