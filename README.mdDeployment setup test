# EPorner Gay Stremio Add‑on

This repository contains a complete [Stremio](https://www.stremio.com/) add‑on that exposes the **gay** category from the [EPorner API v2](https://www.eporner.com/api/v2/).  The add‑on implements the `catalog`, `meta` and `stream` resources required by Stremio and can be run locally or deployed to a serverless platform such as Vercel.

## Features

* **Multiple catalogs** – browse the latest, most popular, top rated and longest gay videos.
* **Metadata** – every item includes poster art, release year, runtime and keywords extracted from EPorner.
* **Streaming** – plays videos using the embed URL returned by EPorner’s API.  When Stremio’s player cannot play the embed URL directly it falls back to the EPorner page.
* **Search support** – use the built‑in search box in Stremio to filter the gay catalog (e.g. `twink`, `bear`, `amateur`).

## Local development

To test the add‑on locally:

```bash
# install dependencies
npm install

# start the add‑on on http://localhost:7000
npm start

# then install it in Stremio by visiting
# http://localhost:7000/manifest.json
```

The `index.js` file contains the main server.  When started with `npm start` it opens an HTTP server on port `7000` (configurable via the `PORT` environment variable).  The add‑on’s manifest will be available at `/manifest.json`, and all catalogs, meta and stream routes follow the [Stremio protocol](https://stremio.github.io/stremio-addon-guide/protocol).  Feel free to inspect or modify the code to suit your needs.

## Deployment on Vercel

This repository includes a `vercel.json` configuration and a serverless function at `api/index.js`.  Once you have a Vercel account:

1. Push this directory to a new Git repository (e.g. on GitHub).
2. In the Vercel dashboard, click **New Project** and import your repository.
3. Choose the **Project Settings** > **Environment Variables** if you need to customise behaviour (none are required by default).
4. Deploy the project.

After deployment your add‑on will be accessible at:

```
https://<your‑deployment>.vercel.app/manifest.json
```

Use the above URL inside Stremio to install the add‑on.  The serverless function automatically enables CORS so it can be loaded from the Stremio desktop and web clients.

## Notes

* The EPorner API does not expose direct MP4 or HLS URLs via its public endpoints.  Instead the `stream` handler extracts the embed URL from the `embed` HTML snippet returned by the API.  Most Stremio players can play this embed; however, if playback fails the add‑on provides the original page URL as a fallback via the `externalUrl` field.
* You can modify the `idPrefixes` and manifest fields to customise where and when your add‑on will be invoked.  See the [Stremio add‑on SDK documentation](https://github.com/Stremio/stremio-addon-sdk) for details.

Enjoy!
