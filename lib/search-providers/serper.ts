import type { SearchResult } from "../types";
import type { SearchProvider } from "./types";

const SERPER_SEARCH_URL = "https://google.serper.dev/search";
const DEFAULT_NUM = 10;

interface SerperOrganic {
  title?: string;
  link?: string;
  snippet?: string;
  date?: string;
}

interface SerperSearchResponse {
  organic?: SerperOrganic[];
}

function getSerperApiKey(): string {
  const key = process.env.SERPER_API_KEY?.trim();
  if (!key) {
    throw new Error("SERPER_API_KEY is not configured");
  }
  return key;
}

function serperResultId(url: string, index: number): string {
  const slug = url
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `serper-${index}-${slug || "result"}`;
}

function mapSerperOrganic(item: SerperOrganic, index: number): SearchResult {
  const url = item.link?.trim() ?? "";
  const publishedAt = item.date?.trim() || undefined;
  return {
    id: serperResultId(url || `missing-url-${index}`, index),
    title: item.title?.trim() ?? "(no title)",
    url,
    snippet: item.snippet?.trim() ?? "",
    publishedAt,
  };
}

export const serperProvider: SearchProvider = {
  name: "Serper",
  id: "serper",
  async search(query, options) {
    const apiKey = getSerperApiKey();
    const num = options?.limit ?? DEFAULT_NUM;
    const q = query.trim();
    if (!q) {
      return { results: [], latencyMs: 0 };
    }

    const started = performance.now();
    const res = await fetch(SERPER_SEARCH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-API-KEY": apiKey,
      },
      body: JSON.stringify({ q, num }),
      cache: "no-store",
    });
    const latencyMs = Math.round(performance.now() - started);

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Serper API error (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`
      );
    }

    const data = (await res.json()) as SerperSearchResponse;
    const items = data.organic ?? [];

    return {
      results: items.map((item, index) => mapSerperOrganic(item, index)),
      latencyMs,
    };
  },
};
