import type { Request, Response, NextFunction } from "express";
import type { Model } from "mongoose";
import { Post, Project, Service } from "../models/Content.js";
import { slugify } from "../utils/slugify.js";
import { cleanRichText } from "../utils/sanitize.js";
import { escapeRe, stripOperators } from "../utils/misc.js";

/* ------------------------------------------------------------- transforms --- */

const RICH: Record<string, string[]> = { posts: ["body"], projects: ["challenge", "solution", "results"], services: ["body"] };
const safeUrl = (v: unknown) => (/^\s*(javascript|vbscript|data:text)/i.test(String(v ?? "")) ? "" : String(v ?? ""));

async function uniqueSlug(model: Model<any>, base: string, excludeId?: string) {
  const root = base || `item-${Date.now().toString(36)}`;
  let slug = root, i = 2;
  while (await model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) slug = `${root}-${i++}`;
  return slug;
}

/** Admin body cleaner shared by posts, projects and services. */
export function contentTransform(key: keyof typeof RICH, model: Model<any>, titleKey = "title") {
  return async (body: any, req: Request) => {
    const b = stripOperators(body);
    for (const k of RICH[key]) if (typeof b[k] === "string") b[k] = await cleanRichText(b[k]);
    for (const k of ["url", "liveUrl", "repoUrl", "appStoreUrl", "playStoreUrl"]) if (k in b) b[k] = safeUrl(b[k]);
    if ("brandColor" in b && !/^(#(?:[0-9a-f]{3}|[0-9a-f]{6}))?$/i.test(String(b.brandColor || "").trim())) b.brandColor = "";
    if ((b.slug !== undefined || (!req.params.id && b[titleKey]))) {
      b.slug = await uniqueSlug(model, slugify(String(b.slug || b[titleKey] || "")).slice(0, 80), req.params.id);
    }
    if (key === "posts") {
      if (typeof b.body === "string") b.readingMinutes = Math.max(1, Math.round(b.body.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220));
      if (b.publishedAt === "") b.publishedAt = null;
      if (b.status === "published" && !b.publishedAt) {
        const existing: any = req.params.id ? await Post.findById(req.params.id).select("publishedAt").lean() : null;
        if (!existing?.publishedAt) b.publishedAt = new Date();
      }
      delete b.views;
    }
    return b;
  };
}

/* ----------------------------------------------------------------- public --- */

const PUBLIC: Record<string, { model: Model<any>; filter: Record<string, unknown>; sort: Record<string, 1 | -1> }> = {
  services: { model: Service, filter: { isPublished: true }, sort: { order: 1, createdAt: 1 } },
  projects: { model: Project, filter: { isPublished: true }, sort: { order: 1, createdAt: -1 } },
};

export function publicList(key: keyof typeof PUBLIC) {
  return async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const c = PUBLIC[key];
      res.set("Cache-Control", "public, max-age=60");
      res.json(await c.model.find(c.filter).sort(c.sort).lean());
    } catch (e) { next(e); }
  };
}

export function publicEntry(key: keyof typeof PUBLIC) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const c = PUBLIC[key];
      const item = await c.model.findOne({ ...c.filter, slug: String(req.params.slug).toLowerCase() }).lean();
      if (!item) return res.status(404).json({ error: "Not found" });
      res.set("Cache-Control", "public, max-age=60");
      res.json(item);
    } catch (e) { next(e); }
  };
}

const livePosts = () => ({ status: "published", $or: [{ publishedAt: null }, { publishedAt: { $lte: new Date() } }] });

export async function publicPosts(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 9));
    const q: Record<string, unknown> = { ...livePosts() };
    if (req.query.type === "blog" || req.query.type === "article") q.type = req.query.type;
    if (req.query.category) q.category = String(req.query.category);
    if (req.query.featured === "true") q.featured = true;
    const search = String(req.query.q || "").trim().slice(0, 80);
    if (search) q.$and = [{ $or: ["title", "excerpt", "tags", "category"].map((f) => ({ [f]: { $regex: escapeRe(search), $options: "i" } })) }];
    const [items, total, categories] = await Promise.all([
      Post.find(q).sort({ publishedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("-body").lean(),
      Post.countDocuments(q),
      Post.distinct("category", livePosts()),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), categories: categories.filter(Boolean).sort() });
  } catch (e) { next(e); }
}

export async function publicPost(req: Request, res: Response, next: NextFunction) {
  try {
    const post: any = await Post.findOneAndUpdate({ ...livePosts(), slug: String(req.params.slug).toLowerCase() }, { $inc: { views: 1 } }, { new: true }).lean();
    if (!post) return res.status(404).json({ error: "Not found" });
    let related = await Post.find({ ...livePosts(), _id: { $ne: post._id }, category: post.category }).sort({ publishedAt: -1 }).limit(3).select("-body").lean();
    if (related.length < 3) related = related.concat(await Post.find({ ...livePosts(), _id: { $nin: [post._id, ...related.map((r: any) => r._id)] } }).sort({ publishedAt: -1 }).limit(3 - related.length).select("-body").lean());
    res.json({ post, related });
  } catch (e) { next(e); }
}

/**
 * A live sitemap built from the database. The public site ships its own /sitemap.xml (generated at build
 * time); this one is a fallback and a way to check what is published right now.
 */
export async function sitemap(_req: Request, res: Response, next: NextFunction) {
  try {
    const { env } = await import("../config/env.js");
    const { Page } = await import("../models/Page.js");
    const base = env.siteUrl;
    const xml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    const [pages, posts, services, projects] = await Promise.all([
      Page.find({ isPublished: true }).select("slug isHome updatedAt").lean(),
      Post.find(livePosts()).select("slug updatedAt").lean(),
      Service.find({ isPublished: true }).select("slug updatedAt").lean(),
      Project.find({ isPublished: true }).select("slug updatedAt").lean(),
    ]);
    const u = (path: string, d?: Date) => `<url><loc>${xml(base + path.split("/").map(encodeURIComponent).join("/"))}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`;
    const urls = [
      ...pages.map((p: any) => u(p.isHome ? "/" : `/${p.slug}`, p.updatedAt)),
      ...posts.map((p: any) => u(`/writing/${p.slug}`, p.updatedAt)), ...services.map((p: any) => u(`/services/${p.slug}`, p.updatedAt)),
      ...projects.map((p: any) => u(`/work/${p.slug}`, p.updatedAt)),
    ];
    res.set("X-Robots-Tag", "noindex");
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
  } catch (e) { next(e); }
}
