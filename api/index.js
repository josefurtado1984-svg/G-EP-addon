const { getRouter } = require('stremio-addon-sdk');

// Import the addon interface from the root index file.  This will
// initialise the addon once and reuse it for all invocations.  When
// executed in a serverless environment (such as Vercel) the module
// cache ensures that we don’t rebuild the addon on every request.
const addonInterface = require('../index.js');

// Create an Express‑style router from the interface.  Stremio’s SDK
// exposes `getRouter()` which returns a function that can handle
// incoming requests according to the add‑on protocol.  This router
// accepts Node.js `req` and `res` objects and can be mounted on
// serverless functions.
const router = getRouter(addonInterface);

module.exports = (req, res) => {
  // CORS headers allow Stremio clients (and browsers) to fetch
  // resources from this domain.  Without these the browser will
  // reject requests due to cross‑origin restrictions.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  // Handle preflight requests used by the browser to check CORS
  // permissions.  These should return quickly with no body.
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  // Vercel attaches the function file path (e.g. `/api/index.js`) to
  // the request URL.  Strip this prefix so that the Stremio router
  // receives the canonical path (e.g. `/manifest.json`).  Without
  // this rewrite the router would treat `/api/index.js/manifest.json`
  // as an unknown route and return 404.
  if (req.url.startsWith('/api/')) {
    req.url = req.url.replace(/^\/api\/index\.js/, '').replace(/^\/api/, '');
    if (req.url === '') req.url = '/';
  }
  // Delegate handling of the request to the Stremio router.  If no
  // route matches, the callback is invoked.  We return a 404 to
  // indicate that the resource is not available.
  router(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Not found');
  });
};