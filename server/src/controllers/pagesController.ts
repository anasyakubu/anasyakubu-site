import type { Request, Response, NextFunction } from "express";
import { Page } from "../models/Page.js";
import { slugify } from "../utils/slugify.js";
import { cleanRichText } from "../utils/sanitize.js";

const RESERVED = new Set(["admin", "api", "uploads", "assets", "src", "favicon", "robots", "sitemap"]);
const HTML = /<\/?[a-z][^>]*>/i;
const MAX_SECTIONS = 60;

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

/**
 * Walk section data and make it safe to store: rich text is sanitised,
 * javascript: links are dropped, and nesting depth is capped.
 */
async function cleanValue(v: unknown, depth = 0): Promise<unknown> {
  if (depth > 8) return null;
  if (typeof v === "string") {
    if (/^\s*(javascript|vbscript|data:text\/html)/i.test(v)) return "";
    return HTML.test(v) ? cleanRichText(v) : v.slice(0, 20000);
  }
  if (Array.isArray(v)) return Promise.all(v.slice(0, 200).map((x) => cleanValue(x, depth + 1)));
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (k.startsWith("$") || k.includes(".")) continue; // never let keys reach Mongo operators
      out[k] = await cleanValue(val, depth + 1);
    }
    return out;
  }
  return typeof v === "number" || typeof v === "boolean" || v === null ? v : null;
}

async function cleanSections(input: unknown) {
  if (!Array.isArray(input)) throw new HttpError(400, "sections must be a list");
  if (input.length > MAX_SECTIONS) throw new HttpError(400, `A page can hold up to ${MAX_SECTIONS} sections`);
  const seen = new Set<string>();
  const out: { id: string; type: string; hidden: boolean; data: unknown }[] = [];
  for (const s of input) {
    if (!s || typeof s !== "object") continue;
    const type = String((s as any).type || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    if (!type) continue;
    let id = String((s as any).id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || `s_${Math.random().toString(36).slice(2, 10)}`;
    while (seen.has(id)) id = `${id}_${Math.random().toString(36).slice(2, 5)}`;
    seen.add(id);
    out.push({ id, type, hidden: !!(s as any).hidden, data: (await cleanValue((s as any).data || {})) || {} });
  }
  return out;
}

async function uniqueSlug(base: string, excludeId?: string) {
  let slug = base, i = 2;
  while (await Page.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${base}-${i++}`;
  return slug;
}

/** Build a safe update object from the request body. */
async function normalise(body: any, existing?: any) {
  const out: Record<string, unknown> = {};
  if (body.title !== undefined) {
    out.title = String(body.title).trim().slice(0, 140);
    if (!out.title) throw new HttpError(400, "The page needs a title");
  }
  const isHome = existing?.isHome;
  if (body.slug !== undefined && !isHome) {
    const slug = slugify(String(body.slug)).slice(0, 80);
    if (!slug) throw new HttpError(400, "The web address needs at least one letter or number");
    if (RESERVED.has(slug) || slug === "home") throw new HttpError(400, `"/${slug}" is reserved — choose another address`);
    if (await Page.exists({ slug, ...(existing ? { _id: { $ne: existing._id } } : {}) })) throw new HttpError(409, `Another page already uses /${slug}`);
    out.slug = slug;
  }
  if (body.isPublished !== undefined) out.isPublished = !!body.isPublished || !!isHome;
  if (body.seo && typeof body.seo === "object") {
    out.seo = { title: String(body.seo.title || "").slice(0, 160), description: String(body.seo.description || "").slice(0, 320), image: String(body.seo.image || "").slice(0, 1000) };
  }
  if (body.sections !== undefined) out.sections = await cleanSections(body.sections);
  return out;
}

const fail = (res: Response, next: NextFunction, e: unknown) => (e instanceof HttpError ? res.status(e.status).json({ error: e.message }) : next(e));

/* ---------------------------------------------------------------- public --- */

export async function publicPage(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const q = slug === "home" ? { isHome: true } : { slug };
    const page: any = await Page.findOne({ ...q, isPublished: true }).lean();
    if (!page) return res.status(404).json({ error: "Page not found" });
    page.sections = (page.sections || []).filter((s: any) => !s.hidden);
    res.set("Cache-Control", "public, max-age=30");
    res.json(page);
  } catch (e) { next(e); }
}

export async function publicPages(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await Page.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).select("title slug isHome updatedAt").lean());
  } catch (e) { next(e); }
}

/* ----------------------------------------------------------------- admin --- */

export async function listPages(req: Request, res: Response, next: NextFunction) {
  try {
    const search = String(req.query.search || "").trim();
    const q = search ? { title: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
    const items = await Page.find(q).sort({ order: 1, createdAt: 1 }).lean();
    res.json({ items, total: items.length, page: 1, pages: 1 });
  } catch (e) { next(e); }
}

export async function getPage(req: Request, res: Response, next: NextFunction) {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) return res.status(404).json({ error: "Page not found" });
    res.json(page);
  } catch (e) { next(e); }
}

export async function createPage(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await normalise({ isPublished: false, sections: [], ...req.body });
    if (!data.title) throw new HttpError(400, "The page needs a title");
    if (!data.slug) throw new HttpError(400, "The page needs a web address");
    const last: any = await Page.findOne().sort({ order: -1 }).select("order").lean();
    const page = await Page.create({ ...data, isHome: false, order: (last?.order ?? -1) + 1 });
    res.status(201).json(page);
  } catch (e) { fail(res, next, e); }
}

export async function updatePage(req: Request, res: Response, next: NextFunction) {
  try {
    const existing = await Page.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Page not found" });
    const data = await normalise(req.body || {}, existing);
    // Promoting a page to home: the old home page gives up the flag, and home is always published.
    if (req.body?.isHome === true && !existing.isHome) {
      await Page.updateMany({ isHome: true }, { $set: { isHome: false } });
      data.isHome = true; data.isPublished = true;
    }
    const page = await Page.findByIdAndUpdate(existing._id, { $set: data }, { new: true, runValidators: true });
    res.json(page);
  } catch (e) { fail(res, next, e); }
}

export async function deletePage(req: Request, res: Response, next: NextFunction) {
  try {
    const page = await Page.findById(req.params.id);
    if (!page) return res.status(404).json({ error: "Page not found" });
    if (page.isHome) return res.status(400).json({ error: "The home page can't be deleted. Make another page the home page first." });
    await page.deleteOne();
    res.json({ ok: true });
  } catch (e) { next(e); }
}

export async function reorderPages(req: Request, res: Response, next: NextFunction) {
  try {
    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
    await Promise.all(ids.map((id, i) => Page.updateOne({ _id: id }, { $set: { order: i } })));
    res.json({ ok: true });
  } catch (e) { next(e); }
}

export async function duplicatePage(req: Request, res: Response, next: NextFunction) {
  try {
    const src: any = await Page.findById(req.params.id).lean();
    if (!src) return res.status(404).json({ error: "Page not found" });
    const slug = await uniqueSlug(`${src.isHome ? "home" : src.slug}-copy`);
    const last: any = await Page.findOne().sort({ order: -1 }).select("order").lean();
    const page = await Page.create({
      title: `${src.title} (copy)`, slug, isHome: false, isPublished: false, seo: src.seo,
      sections: (src.sections || []).map((s: any, i: number) => ({ ...s, id: `${s.id}_c${i}${Math.random().toString(36).slice(2, 5)}` })),
      order: (last?.order ?? -1) + 1,
    });
    res.status(201).json(page);
  } catch (e) { next(e); }
}
