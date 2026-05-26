import type { ProviderId, SearchResult } from "../types";

export type { ProviderId };

export interface SearchOptions {
  limit?: number;
}

export interface SearchProviderResponse {
  results: SearchResult[];
  /** Round-trip latency for the provider search call (e.g. live API). */
  latencyMs?: number;
}

export interface SearchProvider {
  name: string;
  id: ProviderId;
  search(
    query: string,
    options?: SearchOptions
  ): Promise<SearchProviderResponse>;
}
