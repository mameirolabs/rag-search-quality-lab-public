import type { SearchResult } from "../types";
import type { SearchProvider } from "./types";

const EXA_SEARCH_URL = "https://api.exa.ai/search";
const DEFAULT_NUM_RESULTS = 10;
const SNIPPET_MAX_LEN = 2000;

interface ExaResult {
  title?: string;
  url?: string;
  text?: string;
  highlights?: string | string[];
  publishedDate?: string;
}

interface ExaSearchResponse {
  results?: ExaResult[];
}

function getExaApiKey(): string {
  const key = process.env.EXA_API_KEY?.trim();
  if (!key) {
    throw new Error("EXA_API_KEY is not configured");
  }
  return key;
}

function exaResultId(url: string, index: number): string {
  const slug = url
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `exa-${index}-${slug || "result"}`;
}

function highlightsToSnippet(highlights: string | string[] | undefined): string {
  if (highlights == null) return "";
  if (typeof highlights === "string") return highlights.trim();
  return highlights
    .map((h) => h.trim())
    .filter(Boolean)
    .join(" ");
}

function exaSnippet(item: ExaResult): string {
  const text = item.text?.trim();
  if (text) {
    return text.length > SNIPPET_MAX_LEN
      ? `${text.slice(0, SNIPPET_MAX_LEN)}…`
      : text;
  }
  return highlightsToSnippet(item.highlights);
}

function mapExaResult(item: ExaResult, index: number): SearchResult {
  const url = item.url?.trim() ?? "";
  const publishedAt = item.publishedDate?.trim() || undefined;
  return {
    id: exaResultId(url || `missing-url-${index}`, index),
    title: item.title?.trim() ?? "(no title)",
    url,
    snippet: exaSnippet(item),
    publishedAt,
  };
}

export const exaProvider: SearchProvider = {
  name: "Exa",
  id: "exa",
  async search(query, options) {
    const apiKey = getExaApiKey();
    const numResults = options?.limit ?? DEFAULT_NUM_RESULTS;
    const q = query.trim();
    if (!q) {
      return { results: [], latencyMs: 0 };
    }

    const started = performance.now();
    const res = await fetch(EXA_SEARCH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        query: q,
        numResults,
        type: "auto",
        contents: {
          text: true,
          highlights: true,
        },
      }),
      cache: "no-store",
    });
    const latencyMs = Math.round(performance.now() - started);

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Exa API error (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`
      );
    }

    const data = (await res.json()) as ExaSearchResponse;
    const items = data.results ?? [];

    return {
      results: items.map((item, index) => mapExaResult(item, index)),
      latencyMs,
    };
  },
};
