import { getCached, setCached } from "../stremio/cache.js";
import { log } from "../log.js";
import { EPORNER_CATALOG_MAP } from "./manifest.js";
import { extractVideoId, makeId } from "./ids.js";
import { getVideoById, searchVideos, type EpornerThumb, type EpornerVideo } from "./api.js";
import type { StremioCatalogItem, StremioMeta, StremioStream } from "../../shared/schema.js";

const DEFAULT_QUERY = process.env.EPORNER_QUERY || "gay";
const PAGE_SIZE = Number(process.env.EPORNER_PER_PAGE || 24);
const isDebug = () => process.env.DEBUG === "1";

function pageFromSkip(skip: number): number {
  return Math.floor(Math.max(skip, 0) / PAGE_SIZE) + 1;
}

function pickThumb(video: EpornerVideo): string | undefined {
  if (video.default_thumb?.src) return video.default_thumb.src;
  const thumbs = video.thumbs;
  if (Array.isArray(thumbs)) return thumbs.find(t => t?.src)?.src;
  if (thumbs && typeof thumbs === "object") {
    return Object.values(thumbs).find((t: EpornerThumb) => t?.src)?.src;
  }
  return undefined;
}

function keywordsToGenres(keywords?: string): string[] | undefined {
  if (!keywords) return undefined;
  const tags = keywords
    .split(/[,;|]/)
    .map(x => x.trim())
    .filter(Boolean)
    .slice(0, 12);
  return tags.length ? tags : undefined;
}

function lengthToRuntime(video: EpornerVideo): string | undefined {
  if (video.length_min) return `${video.length_min} min`;
  const seconds = Number(video.length_sec || 0);
  if (!seconds) return undefined;
  return `${Math.round(seconds / 60)} min`;
}

function mapVideoToCatalog(video: EpornerVideo): StremioCatalogItem {
  const poster = pickThumb(video);
  return {
    id: makeId(video.id),
    type: "movie",
    name: video.title || `Eporner ${video.id}`,
    poster,
    posterShape: "landscape",
    background: poster,
    runtime: lengthToRuntime(video),
    genres: keywordsToGenres(video.keywords),
  };
}

function mapVideoToMeta(video: EpornerVideo): StremioMeta {
  const poster = pickThumb(video);
  const parts = [
    video.added ? `Added: ${video.added}` : undefined,
    video.views ? `Views: ${video.views}` : undefined,
    video.rate ? `Rating: ${video.rate}` : undefined,
    video.keywords ? `Tags: ${video.keywords}` : undefined,
  ].filter(Boolean);

  return {
    id: makeId(video.id),
    type: "movie",
    name: video.title || `Eporner ${video.id}`,
    poster,
    posterShape: "landscape",
    background: poster,
    description: parts.join("\n"),
    runtime: lengthToRuntime(video),
    genres: keywordsToGenres(video.keywords),
    releaseInfo: video.added,
    website: video.url,
    behaviorHints: { adult: true },
  };
}

export async function getEpornerCatalog(catalogId: string, skip = 0): Promise<StremioCatalogItem[]> {
  const cacheKey = `eporner-catalog:${catalogId}:${skip}`;
  const cached = getCached<StremioCatalogItem[]>("catalog", cacheKey);
  if (cached) return cached;

  const catalog = EPORNER_CATALOG_MAP[catalogId];
  if (!catalog) return [];

  const page = pageFromSkip(skip);
  const query = catalog.query || DEFAULT_QUERY;

  try {
    if (isDebug()) log(`catalog ${catalogId}, query=${query}, page=${page}, order=${catalog.order}`, "eporner");
    const result = await searchVideos({ query, page, perPage: PAGE_SIZE, order: catalog.order });
    const metas = (result.videos || []).map(mapVideoToCatalog);
    setCached("catalog", cacheKey, metas);
    return metas;
  } catch (err: any) {
    log(`catalog failed: ${err.message}`, "eporner");
    return [];
  }
}

export async function searchEpornerContent(query: string, skip = 0): Promise<StremioCatalogItem[]> {
  const safeQuery = `${DEFAULT_QUERY} ${query || ""}`.trim();
  const page = pageFromSkip(skip);
  const cacheKey = `eporner-search:${safeQuery}:${skip}`;
  const cached = getCached<StremioCatalogItem[]>("catalog", cacheKey);
  if (cached) return cached;

  try {
    if (isDebug()) log(`search ${safeQuery}, page=${page}`, "eporner");
    const result = await searchVideos({ query: safeQuery, page, perPage: PAGE_SIZE, order: "latest" });
    const metas = (result.videos || []).map(mapVideoToCatalog);
    setCached("catalog", cacheKey, metas);
    return metas;
  } catch (err: any) {
    log(`search failed: ${err.message}`, "eporner");
    return [];
  }
}

export async function getEpornerMeta(stremioId: string): Promise<StremioMeta | null> {
  const cacheKey = `eporner-meta:${stremioId}`;
  const cached = getCached<StremioMeta>("meta", cacheKey);
  if (cached) return cached;

  try {
    const videoId = extractVideoId(stremioId);
    if (isDebug()) log(`meta ${videoId}`, "eporner");
    const video = await getVideoById(videoId);
    if (!video) return null;
    const meta = mapVideoToMeta(video);
    setCached("meta", cacheKey, meta);
    return meta;
  } catch (err: any) {
    log(`meta failed: ${err.message}`, "eporner");
    return null;
  }
}

export async function getEpornerStreams(stremioId: string): Promise<StremioStream[]> {
  const cacheKey = `eporner-stream:${stremioId}`;
  const cached = getCached<StremioStream[]>("stream", cacheKey);
  if (cached) return cached;

  try {
    const videoId = extractVideoId(stremioId);
    const video = await getVideoById(videoId);
    if (!video) return [];

    const streams: StremioStream[] = [];
    if (video.url) {
      streams.push({
        name: "Eporner",
        title: "Open Eporner video page",
        externalUrl: video.url,
        behaviorHints: { notWebReady: true, bingeGroup: "eporner-external" },
      });
    }
    if (video.embed) {
      streams.push({
        name: "Eporner Embed",
        title: "Open Eporner embed player",
        externalUrl: video.embed,
        behaviorHints: { notWebReady: true, bingeGroup: "eporner-embed" },
      });
    }

    setCached("stream", cacheKey, streams);
    return streams;
  } catch (err: any) {
    log(`stream failed: ${err.message}`, "eporner");
    return [];
  }
}
