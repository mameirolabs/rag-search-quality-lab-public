import type { BenchmarkRun } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(obj: Record<string, unknown>, key: string): string | null {
  const v = obj[key];
  if (typeof v !== "string" || !v.trim()) return null;
  return v;
}

function requireNumber(obj: Record<string, unknown>, key: string): number | null {
  const v = obj[key];
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return v;
}

const STRING_KEYS = ["query", "provider", "timestamp"] as const;
const NUMBER_KEYS = [
  "latencyMs",
  "rawResultCount",
  "keptCount",
  "removedCount",
  "avgRelevance",
  "avgFreshness",
  "avgSourceAuthority",
  "avgSignalDensity",
  "avgSeoGeoPollutionRisk",
  "avgCitationReadiness",
  "avgDeduplication",
  "avgCompositeScore",
] as const;

export function parseBenchmarkRunJson(
  text: string,
  label: string
): { ok: true; run: BenchmarkRun } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: `${label}: JSON is empty.` };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    return { ok: false, error: `${label}: invalid JSON.` };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: `${label}: expected a JSON object.` };
  }

  const strings: Record<(typeof STRING_KEYS)[number], string> = {
    query: "",
    provider: "",
    timestamp: "",
  };
  for (const key of STRING_KEYS) {
    const v = requireString(parsed, key);
    if (v == null) {
      return { ok: false, error: `${label}: missing or invalid string field "${key}".` };
    }
    strings[key] = v;
  }

  const numbers: Record<(typeof NUMBER_KEYS)[number], number> = {
    latencyMs: 0,
    rawResultCount: 0,
    keptCount: 0,
    removedCount: 0,
    avgRelevance: 0,
    avgFreshness: 0,
    avgSourceAuthority: 0,
    avgSignalDensity: 0,
    avgSeoGeoPollutionRisk: 0,
    avgCitationReadiness: 0,
    avgDeduplication: 0,
    avgCompositeScore: 0,
  };
  for (const key of NUMBER_KEYS) {
    const v = requireNumber(parsed, key);
    if (v == null) {
      return { ok: false, error: `${label}: missing or invalid number field "${key}".` };
    }
    numbers[key] = v;
  }

  const run: BenchmarkRun = { ...strings, ...numbers };
  return { ok: true, run };
}
