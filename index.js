const { addonBuilder, getRouter, serveHTTP } = require('stremio-addon-sdk');

// Unified fetch helper. Node 20+ exposes a global `fetch` API.  If it's
// missing (for example on older runtimes) we fall back to the `node-fetch`
// package.  This approach avoids unconditional dynamic imports on modern
// systems but still provides a working fetch on Node 14/16.
let fetchFn;
if (typeof fetch === 'function') {
  fetchFn = fetch;
} else {
  fetchFn = (...args) => import('node-fetch').then(({ default: fn }) => fn(...args));
}

/**
 * Build the Stremio manifest for the EPorner gay category.  The manifest
 * describes the basic information about the add‑on and defines the
 * catalogs offered.  Each catalog corresponds to a different ordering of
 * videos from EPorner (latest, popular, top rated and longest).  The
 * `extra` fields allow Stremio to pass search and skip parameters when
 * browsing or searching the catalog.
 */
const manifest = {
  // A globally unique identifier.  Change this if you fork the add‑on.
  id: 'org.eporner.gay',
  version: '1.0.0',
  name: 'EPorner Gay',
  description: 'Gay video catalog from EPorner with metadata and streams.',
  logo: 'https://www.eporner.com/favicon.ico',
  resources: ['catalog', 'meta', 'stream'],
  types: ['movie'],
  // Do not restrict id prefixes so that Stremio will call the meta and
  // stream handlers for any ID returned by our catalog.  When this
  // property is omitted, the add‑on applies to all IDs.
  catalogs: [
    {
      type: 'movie',
      id: 'eporner-gay-latest',
      name: 'Latest Gay',
      extra: [
        { name: 'search', isRequired: false },
        { name: 'skip', isRequired: false, options: [], default: '0' }
      ]
    },
    {
      type: 'movie',
      id: 'eporner-gay-popular',
      name: 'Popular Gay',
      extra: [
        { name: 'search', isRequired: false },
        { name: 'skip', isRequired: false, options: [], default: '0' }
      ]
    },
    {
      type: 'movie',
      id: 'eporner-gay-top',
      name: 'Top Rated Gay',
      extra: [
        { name: 'search', isRequired: false },
        { name: 'skip', isRequired: false, options: [], default: '0' }
      ]
    },
    {
      type: 'movie',
      id: 'eporner-gay-long',
      name: 'Longest Gay',
      extra: [
        { name: 'search', isRequired: false },
        { name: 'skip', isRequired: false, options: [], default: '0' }
      ]
    }
  ]
};

// Create the add‑on builder using the manifest.  This object manages
// handlers for catalogs, metadata and streams.  We define all three
// handlers below.
const builder = new addonBuilder(manifest);

/**
 * Helper to call the EPorner search API and normalize the response into
 * Stremio metadata objects.  The API supports ordering and search via
 * query parameters.  Pagination is achieved using the `page` parameter.
 *
 * @param {Object} opts Options including query, order, page and per_page
 * @returns {Promise<Array>} A promise that resolves to an array of Stremio metadata
 */
async function fetchSearchVideos({ query, order, page = 1, per_page = 50 }) {
  const url = new URL('https://www.eporner.com/api/v2/video/search/');
  url.searchParams.set('query', query);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(per_page));
  if (order) url.searchParams.set('order', order);
  // Use big thumbnails for better quality.  JSON format is the default,
  // but we include it explicitly in case the API changes defaults.
  url.searchParams.set('thumbsize', 'big');
  url.searchParams.set('format', 'json');

  const resp = await fetchFn(url.toString());
  // Some networks may block or return non‑JSON errors.  We wrap in try/catch.
  let data;
  try {
    data = await resp.json();
  } catch (err) {
    throw new Error(`Failed to parse EPorner search response: ${err.message}`);
  }
  const videos = Array.isArray(data?.videos) ? data.videos : [];
  // Map each video into a minimal Stremio metadata entry.  We include
  // additional fields where available (releaseInfo, runtime, etc.) to
  // enrich the catalog view.
  return videos.map((v) => {
    const releaseYear = v.added ? new Date(v.added).getFullYear().toString() : '';
    const runtime = typeof v.length_sec === 'number' ? Math.floor(v.length_sec / 60) : undefined;
    const poster = v.default_thumb?.src || v.thumbs?.[0]?.src || undefined;
    return {
      id: v.id,
      type: 'movie',
      name: v.title,
      poster: poster,
      background: poster,
      releaseInfo: releaseYear,
      runtime: runtime,
      description: v.title
    };
  });
}

/**
 * Helper to fetch detailed metadata for a single video.  The API
 * endpoint returns a richer payload that includes keywords, views,
 * rating and embed code.  We format these fields into the structure
 * expected by Stremio.
 *
 * @param {string} id Video ID
 * @returns {Promise<Object>} A promise resolving to a metadata object
 */
async function fetchVideoDetails(id) {
  const url = new URL('https://www.eporner.com/api/v2/video/id/');
  url.searchParams.set('id', id);
  url.searchParams.set('thumbsize', 'big');
  url.searchParams.set('format', 'json');
  const resp = await fetchFn(url.toString());
  let data;
  try {
    data = await resp.json();
  } catch (err) {
    throw new Error(`Failed to parse EPorner video response: ${err.message}`);
  }
  // Some fields may be missing depending on the API response.  We
  // defensively check for the presence of each property.
  const poster = data?.default_thumb?.src || data?.thumbs?.[0]?.src;
  const runtime = typeof data?.length_sec === 'number' ? Math.floor(data.length_sec / 60) : undefined;
  const genres = typeof data?.keywords === 'string' ? data.keywords.split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [];
  const meta = {
    id: id,
    type: 'movie',
    name: data?.title || id,
    poster: poster,
    background: poster,
    description: data?.title || id,
    releaseInfo: data?.added || '',
    runtime: runtime,
    genres: genres,
    // We expose the EPorner page in the `videos` field so that
    // Stremio shows a button to visit the original site.  This field
    // accepts an array of objects with `url` and `service` keys.  See
    // https://stremio.github.io/stremio-addon-guide/sdk-guide/step4 for
    // details.
    videos: data?.url ? [ { url: data.url, service: 'web' } ] : []
  };
  return meta;
}

/**
 * Helper to extract the embed URL from the embed HTML snippet.  The
 * EPorner API returns an `embed` field containing HTML code such as
 * `<iframe src="https://www.eporner.com/embed/abcd/" ...></iframe>`.  We
 * parse this snippet using a regular expression to obtain the `src`
 * attribute.  If no `embed` field is available, fall back to the
 * public page URL.
 *
 * @param {string} embedHtml The HTML snippet returned by EPorner
 * @param {string} fallbackUrl The public page URL
 * @returns {string} The embed URL or the fallback URL
 */
function extractEmbedUrl(embedHtml, fallbackUrl) {
  if (typeof embedHtml === 'string') {
    const match = embedHtml.match(/src=["']([^"']+)["']/i);
    if (match && match[1]) {
      return match[1];
    }
  }
  return fallbackUrl;
}

// Define the catalog handler.  Stremio calls this when it needs to
// display a list of videos.  The `id` parameter determines which
// catalog we are serving, while the `extra` field carries optional
// search and pagination data.
builder.defineCatalogHandler(async ({ type, id, extra }) => {
  try {
    // Determine ordering based on the catalog id
    let order = 'latest';
    if (id === 'eporner-gay-popular') order = 'most-popular';
    else if (id === 'eporner-gay-top') order = 'top-rated';
    else if (id === 'eporner-gay-long') order = 'longest';
    // Compose the search query.  We prefix with "gay" to restrict
    // results to the gay category.  If the user typed a search term
    // (extra.search) append it to the query.  When no search term
    // exists, EPorner understands "gay" alone as a valid query.
    const searchTerm = extra?.search ? String(extra.search).trim() : '';
    const query = searchTerm ? `gay ${searchTerm}` : 'gay';
    // Pagination: `skip` tells us how many items were skipped.  Each
    // page contains `per_page` items, so compute the page number.
    const perPage = 50;
    const skip = parseInt(extra?.skip || '0', 10);
    const page = Math.floor(skip / perPage) + 1;
    const videos = await fetchSearchVideos({ query, order, page, per_page: perPage });
    return { metas: videos };
  } catch (err) {
    // On any error return an empty list.  Stremio treats this as no results.
    console.error('[catalog] failed:', err.message);
    return { metas: [] };
  }
});

// Define the metadata handler.  Stremio calls this with a video ID
// when it needs detailed information about a single title.  We call
// EPorner’s video details API and map the fields accordingly.
builder.defineMetaHandler(async ({ id, type }) => {
  try {
    const meta = await fetchVideoDetails(id);
    return { meta };
  } catch (err) {
    console.error('[meta] failed:', err.message);
    return { meta: null };
  }
});

// Define the stream handler.  Stremio calls this when it needs to
// play a video.  We return an array of stream objects.  Each stream
// must contain at least a `url` property that points to a playable
// resource.  EPorner does not expose direct MP4 URLs through its
// public API, but it provides an `embed` snippet that contains a
// playable iframe.  We extract the iframe URL and pass it to
// Stremio.  The `externalUrl` property provides the fallback public
// page; players that do not support embedding may open this URL in
// the browser.
builder.defineStreamHandler(async ({ id, type }) => {
  try {
    const url = new URL('https://www.eporner.com/api/v2/video/id/');
    url.searchParams.set('id', id);
    url.searchParams.set('thumbsize', 'big');
    url.searchParams.set('format', 'json');
    const resp = await fetchFn(url.toString());
    let data;
    try {
      data = await resp.json();
    } catch (err) {
      throw new Error(`Failed to parse EPorner stream response: ${err.message}`);
    }
    const embedUrl = extractEmbedUrl(data?.embed, data?.url);
    const stream = {
      title: 'EPorner',
      url: embedUrl,
      externalUrl: data?.url || embedUrl,
      behaviorHints: {
        // Informs Stremio that this URL can be played directly.  If
        // unsupported, Stremio will open the externalUrl instead.
        notWebReady: false
      }
    };
    return { streams: [stream] };
  } catch (err) {
    console.error('[stream] failed:', err.message);
    return { streams: [] };
  }
});

// Export the interface so that other modules (such as the Vercel
// handler) can mount it.  When this file is the main module (e.g. when
// running `node index.js`) we start an HTTP server locally for
// development purposes.
const addonInterface = builder.getInterface();
module.exports = addonInterface;

if (require.main === module) {
  // When run directly start a local HTTP server.  This is useful for
  // development and testing.  The port defaults to 7000 but can be
  // overridden by the PORT environment variable.
  const port = parseInt(process.env.PORT || '7000', 10);
  serveHTTP(addonInterface, { port });
  console.log(`EPorner Gay Stremio add‑on running at http://localhost:${port}/manifest.json`);
}