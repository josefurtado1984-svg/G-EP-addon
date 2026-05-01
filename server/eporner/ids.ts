const PREFIX = "eporner:";

export function makeId(videoId: string): string {
  return `${PREFIX}${encodeURIComponent(videoId)}`;
}

export function extractVideoId(stremioId: string): string {
  if (!stremioId.startsWith(PREFIX)) return decodeURIComponent(stremioId);
  return decodeURIComponent(stremioId.slice(PREFIX.length));
}

export function isEpornerId(id: string): boolean {
  return id.startsWith(PREFIX);
}
