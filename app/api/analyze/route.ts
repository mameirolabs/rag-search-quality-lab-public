import { NextResponse } from "next/server";
import { partitionAnalyzed, COMPOSITE_THRESHOLD } from "@/lib/evaluators/score-result";
import {
  API_AVAILABLE_PROVIDER_IDS,
  getProvider,
  isApiProviderAvailable,
  isActiveProviderId,
} from "@/lib/search-providers";
import type {
  AnalyzeRequestBody,
  AnalyzeResponse,
  AnalyzeSummary,
} from "@/lib/types";

export async function POST(request: Request) {
  let body: Partial<AnalyzeRequestBody>;
  try {
    body = (await request.json()) as Partial<AnalyzeRequestBody>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.query !== "string" || !body.query.trim()) {
    return NextResponse.json(
      { error: "Field `query` is required (non-empty string)." },
      { status: 400 }
    );
  }

  if (typeof body.provider !== "string" || !isActiveProviderId(body.provider)) {
    return NextResponse.json(
      {
        error: `Field \`provider\` must be one of: ${API_AVAILABLE_PROVIDER_IDS.map((id) => `"${id}"`).join(", ")}.`,
      },
      { status: 400 }
    );
  }

  const query = body.query.trim();
  const providerId = body.provider;
  if (!isApiProviderAvailable(providerId)) {
    return NextResponse.json(
      { error: "Provider is not available in the public build." },
      { status: 403 }
    );
  }

  const provider = getProvider(providerId);

  let rawResults;
  let searchLatencyMs: number | undefined;
  try {
    const searchResponse = await provider.search(query);
    rawResults = searchResponse.results;
    searchLatencyMs = searchResponse.latencyMs;
  } catch (e) {
    const message = e instanceof Error ? e.message : "Search provider failed.";
    const status = message.includes("is not configured") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }

  const { kept, removed } = partitionAnalyzed(query, rawResults);

  const structuredEvidence = {
    query,
    items: kept.map((k) => ({
      title: k.result.title,
      url: k.result.url,
      snippet: k.result.snippet,
      publishedAt: k.result.publishedAt,
      dimensions: k.dimensions,
      rationale: k.reasons,
    })),
  };

  const scoreNote =
    "Dimension scores remain heuristic placeholders—not benchmark conclusions.";
  const notes =
    providerId === "mock"
      ? [
          "Mock provider: fixed templates plus deterministic IDs.",
          "Scores are heuristic placeholders until real retrieval signals exist.",
        ]
      : providerId === "brave"
        ? [
            "Brave Web Search: live results from api.search.brave.com (server-side).",
            scoreNote,
            ...(searchLatencyMs != null
              ? [`Brave search round-trip: ${searchLatencyMs} ms.`]
              : []),
          ]
        : providerId === "serper"
          ? [
              "Serper Google Search: live organic results from google.serper.dev (server-side).",
              scoreNote,
              ...(searchLatencyMs != null
                ? [`Serper search round-trip: ${searchLatencyMs} ms.`]
                : []),
            ]
          : providerId === "tavily"
            ? [
                "Tavily Search: live results from api.tavily.com (server-side).",
                scoreNote,
                ...(searchLatencyMs != null
                  ? [`Tavily search round-trip: ${searchLatencyMs} ms.`]
                  : []),
              ]
            : providerId === "exa"
              ? [
                  "Exa Search: live results from api.exa.ai (server-side).",
                  scoreNote,
                  ...(searchLatencyMs != null
                    ? [`Exa search round-trip: ${searchLatencyMs} ms.`]
                    : []),
                ]
              : [
                  "Internal provider: live results from a server-side search call.",
                  scoreNote,
                  ...(searchLatencyMs != null ? [`Search round-trip: ${searchLatencyMs} ms.`] : []),
                ];

  const summary: AnalyzeSummary = {
    rawCount: rawResults.length,
    keptCount: kept.length,
    removedCount: removed.length,
    compositeThreshold: COMPOSITE_THRESHOLD,
    structuredEvidence,
    notes,
    ...(searchLatencyMs != null ? { searchLatencyMs } : {}),
  };

  const payload: AnalyzeResponse = {
    query,
    provider: providerId,
    rawResults,
    keptResults: kept,
    removedResults: removed,
    summary,
  };

  return NextResponse.json(payload);
}
