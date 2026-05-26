import type { SearchResult } from "../types";
import type { SearchProvider } from "./types";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";
const DEFAULT_MAX_RESULTS = 10;

interface TavilyResult {
  title?: string;
  url?: string;
  content?: string;
  snippet?: string;
  published_date?: string;
  publishedDate?: string;
}

interface TavilySearchResponse {
  results?: TavilyResult[];
}

function getTavilyApiKey(): string {
  const key = process.env.TAVILY_API_KEY?.trim();
  if (!key) {
    throw new Error("TAVILY_API_KEY is not configured");
  }
  return key;
}

function tavilyResultId(url: string, index: number): string {
  const slug = url
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `tavily-${index}-${slug || "result"}`;
}

function mapTavilyResult(item: TavilyResult, index: number): SearchResult {
  const url = item.url?.trim() ?? "";
  const snippet =
    item.content?.trim() || item.snippet?.trim() || "";
  const publishedAt =
    item.published_date?.trim() || item.publishedDate?.trim() || undefined;
  return {
    id: tavilyResultId(url || `missing-url-${index}`, index),
    title: item.title?.trim() ?? "(no title)",
    url,
    snippet,
    publishedAt,
  };
}

export const tavilyProvider: SearchProvider = {
  name: "Tavily",
  id: "tavily",
  async search(query, options) {
    const apiKey = getTavilyApiKey();
    const maxResults = options?.limit ?? DEFAULT_MAX_RESULTS;
    const q = query.trim();
    if (!q) {
      return { results: [], latencyMs: 0 };
    }

    const started = performance.now();
    const res = await fetch(TAVILY_SEARCH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: q,
        max_results: maxResults,
        search_depth: "basic",
      }),
      cache: "no-store",
    });
    const latencyMs = Math.round(performance.now() - started);

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Tavily API error (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`
      );
    }

    const data = (await res.json()) as TavilySearchResponse;
    const items = data.results ?? [];

    return {
      results: items.map((item, index) => mapTavilyResult(item, index)),
      latencyMs,
    };
  },
};
