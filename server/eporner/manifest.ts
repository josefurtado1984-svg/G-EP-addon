export interface StremioManifest {
  id: string;
  version: string;
  name: string;
  description: string;
  logo?: string;
  background?: string;
  resources: string[];
  types: string[];
  catalogs: Array<{
    type: string;
    id: string;
    name: string;
    extra?: Array<{ name: string; isRequired?: boolean; options?: string[] }>;
  }>;
  idPrefixes: string[];
  behaviorHints?: {
    adult?: boolean;
    configurable?: boolean;
  };
}

export const EPORNER_CATALOG_MAP: Record<string, { order: string; name: string; query?: string }> = {
  "eporner-gay-latest": { order: "latest", name: "Eporner Gay - Latest" },
  "eporner-gay-popular": { order: "most-popular", name: "Eporner Gay - Popular" },
  "eporner-gay-top-rated": { order: "top-rated", name: "Eporner Gay - Top Rated" },
  "eporner-gay-longest": { order: "longest", name: "Eporner Gay - Longest" },
};

export function buildEpornerManifest(): StremioManifest {
  const catalogs: StremioManifest["catalogs"] = Object.entries(EPORNER_CATALOG_MAP).map(([id, { name }]) => ({
    type: "movie",
    id,
    name,
    extra: [{ name: "skip" }],
  }));

  catalogs.unshift({
    type: "movie",
    id: "eporner-gay-search",
    name: "Eporner Gay Search",
    extra: [
      { name: "search", isRequired: true },
      { name: "skip" },
    ],
  });

  return {
    id: "community.eporner.gay.stremio.express",
    version: "1.1.0",
    name: "Eporner Gay",
    description: "Gay category catalog, metadata, and external streams powered by the Eporner API v2. Adult content only.",
    logo: "https://www.stremio.com/website/stremio-logo-small.png",
    background: "https://www.stremio.com/website/stremio-logo-small.png",
    resources: ["catalog", "meta", "stream"],
    types: ["movie"],
    catalogs,
    idPrefixes: ["eporner:"],
    behaviorHints: {
      adult: true,
      configurable: false,
    },
  };
}
