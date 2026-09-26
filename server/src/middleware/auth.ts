import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AdminUser } from "../models/AdminUser.js";

export interface AuthedRequest extends Request {
  user?: { id: string; role: "superadmin" | "editor"; name: string; email: string };
}

export const COOKIE_NAME = "dl_token";

export function signToken(payload: { id: string; role: string }) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: "7d" });
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    // Cookie first (same-site deployments), then Authorization header. The
    // header path exists because when the admin panel and the API are on
    // different sites, browsers that block third-party cookies (Safari,
    // Chrome Incognito, and increasingly Chrome by default) silently drop
    // the auth cookie — the login *response* succeeds but the cookie is
    // never stored, so every later request would 401.
    let token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      const header = req.headers.authorization || "";
      if (header.startsWith("Bearer ")) token = header.slice("Bearer ".length).trim();
    }
    if (!token) return res.status(401).json({ error: "Not authenticated" });
    const decoded = jwt.verify(token, env.jwtSecret) as { id: string };
    const user = await AdminUser.findById(decoded.id);
    if (!user || !user.isActive) return res.status(401).json({ error: "Not authenticated" });
    req.user = { id: user.id, role: user.role as "superadmin" | "editor", name: user.name, email: user.email };
    next();
  } catch {
    return res.status(401).json({ error: "Not authenticated" });
  }
}

export function requireRole(role: "superadmin") {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}
