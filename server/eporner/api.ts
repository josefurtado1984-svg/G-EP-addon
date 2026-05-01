import axios, { AxiosRequestConfig } from "axios";
import dns from "dns";
import { HttpsProxyAgent } from "https-proxy-agent";
import { SocksProxyAgent } from "socks-proxy-agent";

dns.setDefaultResultOrder("ipv4first");

const API_BASE = "https://www.eporner.com/api/v2/video";
const TIMEOUT_MS = Number(process.env.EPORNER_TIMEOUT_MS || 20000);
const PROXY = (process.env.EPORNER_PROXY || "").trim();

function agentForProxy(proxy: string) {
  if (!proxy) return undefined;
  if (proxy.startsWith("socks")) return new SocksProxyAgent(proxy);
  return new HttpsProxyAgent(proxy);
}

const proxyAgent = agentForProxy(PROXY);

function requestConfig(): AxiosRequestConfig {
  return {
    timeout: TIMEOUT_MS,
    maxRedirects: 5,
    proxy: false,
    ...(proxyAgent ? { httpAgent: proxyAgent, httpsAgent: proxyAgent } : {}),
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      "Accept": "application/json,text/plain,*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Referer": "https://www.eporner.com/",
      "Origin": "https://www.eporner.com",
    },
    validateStatus: status => status >= 200 && status < 500,
  };
}

export interface EpornerThumb {
  size?: string;
  width?: string | number;
  height?: string | number;
  src?: string;
}

export interface EpornerVideo {
  id: string;
  title: string;
  url?: string;
  embed?: string;
  default_thumb?: EpornerThumb;
  thumbs?: EpornerThumb[] | Record<string, EpornerThumb>;
  keywords?: string;
  views?: string | number;
  rate?: string | number;
  added?: string;
  length_sec?: string | number;
  length_min?: string;
}

export interface EpornerSearchResponse {
  page?: number;
  per_page?: number;
  total_pages?: number;
  total_count?: number;
  videos?: EpornerVideo[];
}

function normalizeError(err: any): string {
  if (err?.code) return `${err.code}: ${err.message}`;
  return err?.message || String(err);
}

export async function searchVideos(params: {
  query: string;
  page: number;
  perPage?: number;
  order?: string;
  thumbsize?: string;
}): Promise<EpornerSearchResponse> {
  const url = `${API_BASE}/search/`;
  try {
    const res = await axios.get<EpornerSearchResponse>(url, {
      ...requestConfig(),
      params: {
        query: params.query,
        page: params.page,
        per_page: params.perPage || Number(process.env.EPORNER_PER_PAGE || 24),
        order: params.order || "latest",
        thumbsize: params.thumbsize || process.env.EPORNER_THUMBSIZE || "big",
        format: "json",
      },
    });

    if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
    return res.data || { videos: [] };
  } catch (err: any) {
    throw new Error(`Eporner search failed: ${normalizeError(err)}`);
  }
}

export async function getVideoById(id: string, thumbsize = process.env.EPORNER_THUMBSIZE || "big"): Promise<EpornerVideo | null> {
  const url = `${API_BASE}/id/`;
  try {
    const res = await axios.get<EpornerVideo>(url, {
      ...requestConfig(),
      params: { id, thumbsize, format: "json" },
    });
    if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
    if (!res.data || !res.data.id) return null;
    return res.data;
  } catch (err: any) {
    throw new Error(`Eporner id lookup failed: ${normalizeError(err)}`);
  }
}
