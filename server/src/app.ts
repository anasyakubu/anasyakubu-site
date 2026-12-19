import express from "express";
import type { Request, Response } from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import publicRoutes from "./routes/public.js";
import adminRoutes from "./routes/admin.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

import * as helmetNS from "helmet";
const helmet = ((helmetNS as any).default ?? helmetNS) as typeof import("helmet").default;

function norm(o: string) { return o.trim().replace(/\/+$/, "").toLowerCase(); }

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  const allowed = new Set(env.clientUrls.map(norm));
  const allowAll = allowed.has("*");
  const corsOptions: cors.CorsOptions = {
    origin(origin, cb) {
      if (!origin || allowAll || allowed.has(norm(origin))) return cb(null, true);
      console.warn(`CORS reject: ${origin}. Allowed: ${[...allowed].join(", ")} (set CLIENT_URL)`);
      cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  };
  app.use(cors(corsOptions));
  app.options("*", cors(corsOptions));

  // The API is data for the site, not pages: keep its JSON out of search results.
  app.use((req, res, next) => { if (!req.path.startsWith(env.storage.routePath)) res.setHeader("X-Robots-Tag", "noindex, nofollow"); next(); });
  app.get("/robots.txt", (_req, res) => res.type("text/plain").send("User-agent: *\nDisallow: /\n"));

  app.use(express.json({ limit: "5mb" }));
  app.use(express.text({ type: "text/plain", limit: "16kb" })); // navigator.sendBeacon (analytics)
  app.use(cookieParser());

  if (env.storage.serveUploads) {
    app.use(env.storage.routePath, express.static(env.storage.uploadDir, { maxAge: "7d", fallthrough: true, index: false }));
  }

  app.get("/", (_req, res) => res.json({ ok: true, name: "Anas Yakubu — portfolio API", health: "/api/v1/health" }));
  app.get("/api/v1/health", (_req, res) => res.json({ ok: true, allowedOrigins: [...allowed], db: mongoose.connection.readyState === 1 ? "connected" : "disconnected", database: mongoose.connection.name || null }));
  app.use("/api/v1", publicRoutes);
  app.use("/api/v1/admin", adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

// Serverless handler (Vercel). Connection is cached across warm invocations.
let _app: ReturnType<typeof createApp> | undefined;
let _conn: Promise<unknown> | undefined;

function lazyConnect() {
  if (!_conn) {
    mongoose.set("strictQuery", true);
    // Same database as `npm run seed` and local dev — without dbName MongoDB silently falls back to "test".
    _conn = mongoose.connect(env.mongoUri, { dbName: env.mongoName, serverSelectionTimeoutMS: 8000 }).catch((err) => { _conn = undefined; throw err; });
  }
  return _conn;
}

export default async function handler(req: Request, res: Response) {
  try { await lazyConnect(); }
  catch (err: any) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Database connection failed", hint: "Check MONGODB_URI and Atlas network access.", detail: err?.message || String(err) }));
    return;
  }
  if (!_app) _app = createApp();
  return _app(req, res);
}
