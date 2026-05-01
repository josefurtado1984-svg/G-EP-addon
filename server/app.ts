import express from "express";
import { registerRoutes } from "./routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  registerRoutes(app);
  return app;
}

const app = createApp();
export default app;
