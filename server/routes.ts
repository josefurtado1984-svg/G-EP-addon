import type { Request, Response } from "express";
import { getEpornerCatalog, getEpornerMeta, getEpornerStreams } from "./eporner/provider.js";
import { manifest } from "./eporner/manifest.js";
import { parseStremioExtra } from "./stremio-extra.js";

function paramToString(value: string | string[] | undefined, fallback = ""): string {
  if (Array.isArray(value)) return value[0] || fallback;
  return value || fallback;
}

export function registerRoutes(app: any) {
  app.get(["/manifest.json", "/eporner/manifest.json"], (_req: Request, res: Response) => {
    res.json(manifest);
  });

  app.get(
    [
      "/catalog/:type/:id.json",
      "/catalog/:type/:id/:extra.json",
      "/eporner/catalog/:type/:id.json",
      "/eporner/catalog/:type/:id/:extra.json"
    ],
    async (req: Request, res: Response) => {
      try {
        const id = paramToString(req.params.id);
        const extra = paramToString(req.params.extra);
        const extraPairs = parseStremioExtra(extra);
        const skip = Number(extraPairs.skip || 0);

        const metas = extraPairs.search
          ? await getEpornerCatalog("eporner-gay-search", skip, String(extraPairs.search))
          : await getEpornerCatalog(id, skip);

        res.json({ metas });
      } catch (error) {
        console.error("[catalog] failed:", error);
        res.json({ metas: [] });
      }
    }
  );

  app.get(["/meta/:type/:id.json", "/eporner/meta/:type/:id.json"], async (req: Request, res: Response) => {
    try {
      const id = paramToString(req.params.id);
      const meta = await getEpornerMeta(id);
      res.json({ meta });
    } catch (error) {
      console.error("[meta] failed:", error);
      res.json({ meta: null });
    }
  });

  app.get(["/stream/:type/:id.json", "/eporner/stream/:type/:id.json"], async (req: Request, res: Response) => {
    try {
      const id = paramToString(req.params.id);
      const streams = await getEpornerStreams(id);
      res.json({ streams });
    } catch (error) {
      console.error("[stream] failed:", error);
      res.json({ streams: [] });
    }
  });

  app.get(["/", "/eporner"], (_req: Request, res: Response) => {
    res.redirect("/manifest.json");
  });
}