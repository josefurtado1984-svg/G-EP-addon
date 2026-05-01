# Eporner Gay Stremio Addon — Express Pattern

A Stremio addon for the Eporner API v2 Gay category, re-implemented in the same general pattern as the attached Asset-Extractor project:

- Express HTTP server
- provider-specific `manifest.ts`, `provider.ts`, `ids.ts`, `api.ts`
- route handlers for `manifest`, `catalog`, `meta`, and `stream`
- provider-prefixed routes and root Stremio routes
- cache layer
- diagnostic command
- `0.0.0.0` bind so Stremio can use `localhost`, `127.0.0.1`, or the LAN IP

## Install

```bash
npm install
```

## Diagnose API access

```bash
npm run diagnose
```

Expected: JSON with `"ok": true` and at least one result.

## Start

```bash
npm start
```

Default manifest:

```text
http://127.0.0.1:7000/manifest.json
```

The server also prints LAN URLs like:

```text
http://192.168.x.x:7000/manifest.json
```

Use the LAN URL if Stremio refuses `localhost` / `127.0.0.1`.

## Stremio URLs

Root pattern:

```text
http://127.0.0.1:7000/manifest.json
http://127.0.0.1:7000/catalog/movie/eporner-gay-latest.json
http://127.0.0.1:7000/meta/movie/eporner:VIDEO_ID.json
http://127.0.0.1:7000/stream/movie/eporner:VIDEO_ID.json
```

Provider-prefixed pattern, similar to Asset-Extractor:

```text
http://127.0.0.1:7000/eporner/manifest.json
http://127.0.0.1:7000/eporner/catalog/movie/eporner-gay-latest.json
```

## Catalogs

- Eporner Gay Search
- Eporner Gay - Latest
- Eporner Gay - Popular
- Eporner Gay - Top Rated
- Eporner Gay - Longest

## Environment

Copy `.env.example` to `.env` if needed:

```bash
copy .env.example .env
```

Useful values:

```env
PORT=7000
HOST=0.0.0.0
EPORNER_QUERY=gay
EPORNER_PER_PAGE=24
EPORNER_PROXY=http://127.0.0.1:7890
```

Use `EPORNER_PROXY` only when your VPN/client exposes a local proxy.

## Notes

The Eporner API provides metadata and page/embed URLs. It does not expose direct MP4/HLS stream files through the documented API, so the addon returns external stream entries for the Eporner page and embed player.

## Vercel deployment

This project includes Vercel serverless deployment support:

- `api/index.ts` exports the Express app for `@vercel/node`.
- `server/app.ts` builds the Express app without opening a local port.
- `server/index.ts` is still used for local `npm start`.
- `vercel.json` rewrites all paths to the serverless Express handler, so Stremio routes stay clean:

```text
https://YOUR-PROJECT.vercel.app/manifest.json
https://YOUR-PROJECT.vercel.app/catalog/movie/eporner-gay-latest.json
https://YOUR-PROJECT.vercel.app/meta/movie/eporner:VIDEO_ID.json
https://YOUR-PROJECT.vercel.app/stream/movie/eporner:VIDEO_ID.json
```

### Deploy with Vercel CLI

```bash
npm install
npm run check
npx vercel
```

For production:

```bash
npx vercel --prod
```

Install the deployed addon in Stremio using:

```text
https://YOUR-PROJECT.vercel.app/manifest.json
```

### Vercel environment variables

Recommended defaults are already set in `vercel.json`. Add only if needed:

```env
EPORNER_QUERY=gay
EPORNER_PER_PAGE=24
EPORNER_THUMBSIZE=big
EPORNER_TIMEOUT_MS=20000
EPORNER_PROXY=
```

Leave `HOST` and `PORT` unset on Vercel. They are only for local server mode.
