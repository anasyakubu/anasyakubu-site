import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";

/**
 * The public site is prerendered to static HTML at build time, so content changes need a rebuild to
 * reach search engines and link previews. When SITE_REBUILD_HOOK_URLS is set (Vercel / Netlify deploy
 * hooks), saving content triggers them. Calls are throttled so a burst of edits causes one rebuild.
 */
const THROTTLE_MS = 90_000;
let last = 0;
let pending: ReturnType<typeof setTimeout> | null = null;

export const rebuildConfigured = () => env.rebuildHooks.length > 0;

export async function triggerRebuild(reason: string): Promise<{ ok: number; failed: number }> {
  last = Date.now();
  const results = await Promise.allSettled(env.rebuildHooks.map((url) => fetch(url, { method: "POST", signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); })));
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed) console.warn(`Site rebuild (${reason}): ${failed} of ${results.length} deploy hooks failed`);
  return { ok: results.length - failed, failed };
}

/** Express middleware for content routes: after a successful write, schedule a rebuild. */
export function rebuildOnWrite(req: Request, res: Response, next: NextFunction) {
  if (!rebuildConfigured() || req.method === "GET") return next();
  res.on("finish", () => {
    if (res.statusCode >= 400) return;
    const wait = Math.max(0, last + THROTTLE_MS - Date.now());
    if (wait === 0) { void triggerRebuild(`${req.method} ${req.path}`); return; }
    if (!pending) pending = setTimeout(() => { pending = null; void triggerRebuild("batched edits"); }, wait);
  });
  next();
}
