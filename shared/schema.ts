export interface StremioCatalogItem {
  id: string;
  type: "movie";
  name: string;
  poster?: string;
  posterShape?: "poster" | "landscape" | "square";
  background?: string;
  description?: string;
  releaseInfo?: string;
  runtime?: string;
  genres?: string[];
}

export interface StremioMeta extends StremioCatalogItem {
  videos?: unknown[];
  website?: string;
  behaviorHints?: Record<string, unknown>;
}

export interface StremioStream {
  name: string;
  title?: string;
  url?: string;
  externalUrl?: string;
  behaviorHints?: Record<string, unknown>;
}
