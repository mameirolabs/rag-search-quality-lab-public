import type { SearchResult } from "../types";
import type { SearchProvider } from "./types";

const BRAVE_WEB_SEARCH_URL = "https://api.search.brave.com/res/v1/web/search";
const DEFAULT_COUNT = 10;

interface BraveWebResult {
  title?: string;
  url?: string;
  description?: string;
  age?: string;
  page_age?: string;
}

interface BraveWebSearchResponse {
  web?: {
    results?: BraveWebResult[];
  };
}

function getBraveApiKey(): string {
  const key = process.env.BRAVE_API_KEY?.trim();
  if (!key) {
    throw new Error("BRAVE_API_KEY is not configured");
  }
  return key;
}

function braveResultId(url: string, index: number): string {
  const slug = url
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `brave-${index}-${slug || "result"}`;
}

function mapBraveResult(item: BraveWebResult, index: number): SearchResult {
  const url = item.url?.trim() ?? "";
  const publishedAt = item.page_age?.trim() || item.age?.trim() || undefined;
  return {
    id: braveResultId(url || `missing-url-${index}`, index),
    title: item.title?.trim() ?? "(no title)",
    url,
    snippet: item.description?.trim() ?? "",
    publishedAt,
  };
}

export const braveProvider: SearchProvider = {
  name: "Brave Search",
  id: "brave",
  async search(query, options) {
    const apiKey = getBraveApiKey();
    const count = options?.limit ?? DEFAULT_COUNT;
    const q = query.trim();
    if (!q) {
      return { results: [], latencyMs: 0 };
    }

    const url = new URL(BRAVE_WEB_SEARCH_URL);
    url.searchParams.set("q", q);
    url.searchParams.set("count", String(count));

    const started = performance.now();
    const res = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": apiKey,
      },
      cache: "no-store",
    });
    const latencyMs = Math.round(performance.now() - started);

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Brave Search API error (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`
      );
    }

    const data = (await res.json()) as BraveWebSearchResponse;
    const items = data.web?.results ?? [];

    return {
      results: items.map((item, index) => mapBraveResult(item, index)),
      latencyMs,
    };
  },
};
