import type { ProviderId } from "./types";

export const PUBLIC_PROVIDER_IDS = [
  "mock",
  "brave",
  "serper",
  "tavily",
  "exa",
] as const satisfies readonly ProviderId[];

export const ACTIVE_PROVIDER_IDS = PUBLIC_PROVIDER_IDS;
export const VISIBLE_PROVIDER_IDS = PUBLIC_PROVIDER_IDS;
export const API_AVAILABLE_PROVIDER_IDS = PUBLIC_PROVIDER_IDS;

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  mock: "Mock",
  brave: "Brave",
  serper: "Serper",
  tavily: "Tavily",
  exa: "Exa",
};

export function providerDisplayName(id: ProviderId): string {
  return PROVIDER_LABELS[id];
}

export const PUBLIC_COMPARE_PANEL_IDS = [
  "brave",
  "serper",
  "tavily",
  "exa",
] as const satisfies readonly ProviderId[];

export const COMPARE_PANEL_IDS = PUBLIC_COMPARE_PANEL_IDS;

export type ComparePanelId = (typeof COMPARE_PANEL_IDS)[number];

export const PUBLIC_COMPARE_PANELS: { id: ComparePanelId; label: string }[] = [
  { id: "brave", label: providerDisplayName("brave") },
  { id: "serper", label: providerDisplayName("serper") },
  { id: "tavily", label: providerDisplayName("tavily") },
  { id: "exa", label: providerDisplayName("exa") },
];

export const COMPARE_PANELS = PUBLIC_COMPARE_PANELS;
export const VISIBLE_COMPARE_PANELS = PUBLIC_COMPARE_PANELS;
