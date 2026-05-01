import "dotenv/config";
import http from "http";
import os from "os";
import app from "./app.js";
import { log } from "./log.js";

function getLocalIPv4s(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(nets)) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) ips.push(entry.address);
    }
  }
  return ips;
}

const server = http.createServer(app);
const port = Number(process.env.PORT || 7000);
const host = process.env.HOST || "0.0.0.0";

server.listen({ port, host }, () => {
  log(`serving on http://${host}:${port}`);
  log(`manifest: http://127.0.0.1:${port}/manifest.json`);
  for (const ip of getLocalIPv4s()) {
    log(`LAN manifest: http://${ip}:${port}/manifest.json`);
  }
});
