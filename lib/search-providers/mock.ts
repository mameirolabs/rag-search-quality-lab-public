import type { SearchResult } from "../types";
import type { SearchProvider } from "./types";

function slug(s: string, max = 48): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, max);
}

/** Deterministic pseudo-random 0..1 from string */
function hash01(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  return ((h >>> 0) % 10000) / 10000;
}

const MOCK_TEMPLATES: Omit<SearchResult, "id">[] = [
  {
    title: "Official docs: related topic",
    url: "https://docs.example.org/stable/reference/core-concepts",
    snippet:
      "Authoritative overview with versioned anchors, changelog links, and copy-pastable code blocks aligned with current APIs.",
    publishedAt: "2026-03-12",
  },
  {
    title: "Engineering blog — deep dive",
    url: "https://eng.blog.example.com/posts/implementation-notes",
    snippet:
      "Measured latency breakdown, failure modes, and links to primary sources. Includes reproducible commands and dataset hashes.",
    publishedAt: "2026-04-01",
  },
  {
    title: "Archived mirror (stale)",
    url: "https://archive.olddocs.example.net/v0.7/page",
    snippet:
      "This page was last meaningful in 2019. Several APIs described here were removed; snippets may mislead retrieval-augmented systems.",
    publishedAt: "2019-08-20",
  },
  {
    title: "Top 10 Ultimate Guide (SEO)",
    url: "https://affiliate-hub.example/top-10-ultimate-guide-best-deals",
    snippet:
      "Click here now!!! We reviewed everything so you do not have to. Number 7 will shock you. Sponsored. Affiliate links throughout.",
    publishedAt: "2026-05-01",
  },
  {
    title: "Duplicate cluster A",
    url: "https://content-farm.example/articles/summary-of-same-topic",
    snippet:
      "In this article we will discuss the topic. First, what is the topic? The topic is important. Many people ask about the topic.",
    publishedAt: "2026-04-28",
  },
  {
    title: "Duplicate cluster B (near-duplicate)",
    url: "https://mirror-farm.example/posts/summary-of-same-topic-copy",
    snippet:
      "In this article we discuss the topic. First: what is the topic? The topic matters. People often ask about the topic online.",
    publishedAt: "2026-04-29",
  },
  {
    title: "Forum thread — low signal",
    url: "https://forum.example/thread/982341?page=47",
    snippet: "idk lol try restarting. works on my machine. +1 bump",
    publishedAt: "2026-01-03",
  },
  {
    title: "Standards body / primary spec",
    url: "https://specs.example-ietf.org/rfc-style-document.html",
    snippet:
      "Normative definitions, BNF fragments, security considerations, and IANA considerations with stable section numbering for citations.",
    publishedAt: "2025-11-10",
  },
];

export const mockProvider: SearchProvider = {
  name: "Mock",
  id: "mock",
  async search(query: string) {
    return { results: mockSearch(query) };
  },
};

export function mockSearch(query: string): SearchResult[] {
  const q = query.trim() || "(empty query)";
  const base = slug(q) || "query";

  return MOCK_TEMPLATES.map((t, i) => {
    const id = `${base}-${i}-${(hash01(`${q}:${i}`) * 1e6).toFixed(0)}`;
    return {
      id,
      title: t.title.includes("Official")
        ? `${t.title} — “${q.slice(0, 40)}”`
        : t.title,
      url: t.url,
      snippet: `${t.snippet} Context: user query “${q.slice(0, 120)}${q.length > 120 ? "…" : ""}”.`,
      publishedAt: t.publishedAt,
    };
  });
}
