import "dotenv/config";
import { searchVideos } from "./eporner/api.js";

const query = process.env.EPORNER_QUERY || "gay";
const result = await searchVideos({ query, page: 1, perPage: 2, order: "latest", thumbsize: "big" });
console.log(JSON.stringify({
  ok: true,
  query,
  count: result.videos?.length || 0,
  first: result.videos?.[0] ? {
    id: result.videos[0].id,
    title: result.videos[0].title,
    url: result.videos[0].url,
  } : null,
}, null, 2));
