import NodeCache from "node-cache";

const caches = {
  catalog: new NodeCache({ stdTTL: 15 * 60, checkperiod: 60 }),
  meta: new NodeCache({ stdTTL: 6 * 60 * 60, checkperiod: 120 }),
  stream: new NodeCache({ stdTTL: 30 * 60, checkperiod: 60 }),
};

type CacheBucket = keyof typeof caches;

export function getCached<T>(bucket: CacheBucket, key: string): T | undefined {
  return caches[bucket].get<T>(key);
}

export function setCached<T>(bucket: CacheBucket, key: string, value: T): void {
  caches[bucket].set(key, value);
}

export function clearAllCaches(): void {
  Object.values(caches).forEach(cache => cache.flushAll());
}

export function getCacheStats() {
  return Object.fromEntries(Object.entries(caches).map(([k, cache]) => [k, cache.getStats()]));
}
