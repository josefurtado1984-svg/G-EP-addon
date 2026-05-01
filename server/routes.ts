import type { Express, Request, Response } from "express";
import { clearAllCaches, getCacheStats } from "./stremio/cache.js";
import { log } from "./log.js";
import { buildEpornerManifest } from "./eporner/manifest.js";
import { getEpornerCatalog, getEpornerMeta, getEpornerStreams, searchEpornerContent } from "./eporner/provider.js";

const startedAt = Date.now();

function parseStremioExtra(extra = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of extra.split("&")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    result[decodeURIComponent(part.slice(0, eq))] = decodeURIComponent(part.slice(eq + 1));
  }
  return result;
}

function requestBaseUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}`;
}

async function catalogHandler(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const extraPairs = parseStremioExtra(req.params.extra || "");
    const querySearch = typeof req.query.search === "string" ? req.query.search : undefined;
    const search = extraPairs.search || querySearch;
    const skipRaw = extraPairs.skip || (typeof req.query.skip === "string" ? req.query.skip : "0");
    const skip = Number.parseInt(skipRaw || "0", 10) || 0;

    log(`catalog request: ${id}, skip=${skip}, search=${search || "none"}`, "stremio");

    const metas = id === "eporner-gay-search" && search
      ? await searchEpornerContent(search, skip)
      : await getEpornerCatalog(id, skip);

    res.json({ metas });
  } catch (err: any) {
    log(`catalog error: ${err.message}`, "stremio");
    res.json({ metas: [] });
  }
}

async function metaHandler(req: Request, res: Response) {
  try {
    const { id } = req.params;
    log(`meta request: ${id}`, "stremio");
    const meta = await getEpornerMeta(id);
    res.json({ meta });
  } catch (err: any) {
    log(`meta error: ${err.message}`, "stremio");
    res.json({ meta: null });
  }
}

async function streamHandler(req: Request, res: Response) {
  try {
    const { id } = req.params;
    log(`stream request: ${id}`, "stremio");
    const streams = await getEpornerStreams(id);
    res.json({ streams });
  } catch (err: any) {
    log(`stream error: ${err.message}`, "stremio");
    res.json({ streams: [] });
  }
}

export function registerRoutes(app: Express): void {
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  app.get("/", (req, res) => {
    const base = requestBaseUrl(req);
    res.type("html").send(`<!doctype html>
<html><head><meta charset="utf-8"><title>Eporner Gay Stremio Addon</title></head>
<body style="font-family:Arial,sans-serif;max-width:900px;margin:40px auto;line-height:1.5">
<h1>Eporner Gay Stremio Addon</h1>
<p>Status: running</p>
<ul>
<li><a href="${base}/manifest.json">${base}/manifest.json</a></li>
<li><a href="${base}/catalog/movie/eporner-gay-latest.json">Latest catalog JSON</a></li>
<li><a href="${base}/health">Health</a></li>
</ul>
<p>Install in Stremio Desktop using the manifest URL above.</p>
</body></html>`);
  });

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      name: "Eporner Gay Stremio Addon",
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      cache: getCacheStats(),
    });
  });

  app.get("/cache/clear", (_req, res) => {
    clearAllCaches();
    res.json({ ok: true });
  });

  // Root manifest and root Stremio routes.
  app.get("/manifest.json", (_req, res) => res.json(buildEpornerManifest()));
  app.get("/catalog/:type/:id.json", catalogHandler);
  app.get("/catalog/:type/:id/:extra.json", catalogHandler);
  app.get("/meta/:type/:id.json", metaHandler);
  app.get("/stream/:type/:id.json", streamHandler);

  // Provider-prefixed routes, matching the attached Asset-Extractor multi-provider layout.
  app.get("/eporner/manifest.json", (_req, res) => res.json(buildEpornerManifest()));
  app.get("/eporner/catalog/:type/:id.json", catalogHandler);
  app.get("/eporner/catalog/:type/:id/:extra.json", catalogHandler);
  app.get("/eporner/meta/:type/:id.json", metaHandler);
  app.get("/eporner/stream/:type/:id.json", streamHandler);
}
