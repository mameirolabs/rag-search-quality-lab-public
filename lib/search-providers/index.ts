import { braveProvider } from "./brave";
import { exaProvider } from "./exa";
import { mockProvider } from "./mock";
import { serperProvider } from "./serper";
import { tavilyProvider } from "./tavily";
import type { ProviderId, SearchProvider } from "./types";
import {
  ACTIVE_PROVIDER_IDS,
  API_AVAILABLE_PROVIDER_IDS,
  PROVIDER_LABELS,
  PUBLIC_PROVIDER_IDS,
  VISIBLE_PROVIDER_IDS,
  providerDisplayName,
} from "../provider-visibility";

export type { ProviderId } from "../types";
export type {
  SearchOptions,
  SearchProvider,
  SearchProviderResponse,
} from "./types";
export {
  ACTIVE_PROVIDER_IDS,
  API_AVAILABLE_PROVIDER_IDS,
  PROVIDER_LABELS,
  PUBLIC_PROVIDER_IDS,
  VISIBLE_PROVIDER_IDS,
  providerDisplayName,
};

export const providerRegistry: Record<ProviderId, SearchProvider> = {
  mock: mockProvider,
  brave: braveProvider,
  serper: serperProvider,
  tavily: tavilyProvider,
  exa: exaProvider,
};

export function isActiveProviderId(
  id: string
): id is (typeof ACTIVE_PROVIDER_IDS)[number] {
  return ACTIVE_PROVIDER_IDS.some((active) => active === id);
}

export function isApiProviderAvailable(id: ProviderId): boolean {
  return API_AVAILABLE_PROVIDER_IDS.some((active) => active === id);
}

export function getProvider(providerId: ProviderId): SearchProvider {
  const provider = providerRegistry[providerId];
  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }
  return provider;
}
