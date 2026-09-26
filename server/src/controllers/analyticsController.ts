import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Visit, Booking, Subscriber } from "../models/Inbox.js";
import { ContactSubmission } from "../models/ContactSubmission.js";
import { Post, Project, Service } from "../models/Content.js";
import { Page } from "../models/Page.js";
import { ThemeSettings } from "../models/ThemeSettings.js";
import { clientIp, locate } from "../utils/geo.js";
import { BOT_RE, parseUA } from "../utils/ua.js";
import { clip, escapeRe, toCsv } from "../utils/misc.js";
import { todayIn } from "../utils/booking.js";

const MASK_IP = process.env.ANALYTICS_MASK_IP === "true";
const maskIp = (ip: string) => (!MASK_IP ? ip : ip.includes(":") ? ip.split(":").slice(0, 3).join(":") + "::" : ip.replace(/\.\d+$/, ".0"));
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

/* ----------------------------------------------------------------- collect --- */
export async function track(req: Request, res: Response, next: NextFunction) {
  try {
    const ua = String(req.headers["user-agent"] || "");
    if (!ua || BOT_RE.test(ua)) return res.status(204).end();
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const path = clip(b.path, 300);
    if (!path.startsWith("/") || path.startsWith("/admin")) return res.status(204).end();
    const ip = clientIp(req);
    const selfHost = (req.headers.origin ? host(String(req.headers.origin)) : "") || host(String(req.headers.referer || ""));
    const refHost = host(String(b.referrer || ""));
    const visit = await Visit.create({
      visitorId: clip(b.visitorId, 40) || "anon", sessionId: clip(b.sessionId, 40) || "anon", path, title: clip(b.title, 200),
      referrer: clip(b.referrer, 500), referrerHost: refHost && refHost !== selfHost ? refHost : "",
      utmSource: clip(b.utmSource, 80), utmMedium: clip(b.utmMedium, 80), utmCampaign: clip(b.utmCampaign, 120),
      ip: maskIp(ip), ...locate(req, ip), ...parseUA(ua),
      screen: clip(b.screen, 20), language: clip(b.language, 20), timezone: clip(b.timezone, 60), isNewVisitor: !!b.isNew,
    });
    res.status(201).json({ id: visit._id });
  } catch (e) { next(e); }
}

export async function ping(req: Request, res: Response) {
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const seconds = Math.min(3600, Math.max(0, Math.round(Number(b.seconds) || 0)));
    if (mongoose.isValidObjectId(b.id) && seconds) await Visit.updateOne({ _id: b.id, createdAt: { $gte: new Date(Date.now() - 2 * 3600000) } }, { $set: { durationSec: seconds } });
  } catch { /* ignore */ }
  res.status(204).end();
}

/* ------------------------------------------------------------------- report --- */
const RANGES: Record<string, { ms: number; unit: "hour" | "day" | "month" }> = {
  "24h": { ms: 864e5, unit: "hour" }, "7d": { ms: 7 * 864e5, unit: "day" }, "30d": { ms: 30 * 864e5, unit: "day" }, "90d": { ms: 90 * 864e5, unit: "day" }, "365d": { ms: 365 * 864e5, unit: "month" },
};
async function tz() { const t: any = await ThemeSettings.findOne({ singleton: "theme" }).select("booking").lean(); return t?.booking?.timezone || "Africa/Lagos"; }

async function distinctCount(match: Record<string, unknown>, field: string) {
  const r = await Visit.aggregate([{ $match: match }, { $group: { _id: `$${field}` } }, { $count: "n" }]);
  return r[0]?.n || 0;
}
async function topBy(match: Record<string, unknown>, keys: Record<string, string>, limit = 20) {
  const id = Object.fromEntries(Object.entries(keys).map(([k, f]) => [k, `$${f}`]));
  const rows = await Visit.aggregate([{ $match: match }, { $group: { _id: { ...id, v: "$visitorId" } } }, { $group: { _id: Object.fromEntries(Object.keys(keys).map((k) => [k, `$_id.${k}`])), visitors: { $sum: 1 } } }, { $sort: { visitors: -1 } }, { $limit: limit }]);
  return rows.map((r) => ({ ...r._id, visitors: r.visitors }));
}

function buckets(since: Date, unit: "hour" | "day" | "month", zone: string) {
  const out: { key: string; label: string }[] = [];
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-GB", { timeZone: zone, ...o });
  const keyOf = (d: Date) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
    return unit === "hour" ? `${p.year}-${p.month}-${p.day} ${p.hour}` : unit === "day" ? `${p.year}-${p.month}-${p.day}` : `${p.year}-${p.month}`;
  };
  const step = unit === "hour" ? 3600e3 : 864e5;
  const seen = new Set<string>();
  for (let t = since.getTime(); t <= Date.now() + step; t += step) {
    const d = new Date(Math.min(t, Date.now())); const key = keyOf(d);
    if (seen.has(key)) continue; seen.add(key);
    out.push({ key, label: unit === "hour" ? fmt(d, { hour: "2-digit", minute: "2-digit" }) : unit === "day" ? fmt(d, { day: "numeric", month: "short" }) : fmt(d, { month: "short", year: "2-digit" }) });
  }
  return { out, format: unit === "hour" ? "%Y-%m-%d %H" : unit === "day" ? "%Y-%m-%d" : "%Y-%m" };
}

export async function overview(req: Request, res: Response, next: NextFunction) {
  try {
    const r = RANGES[String(req.query.range)] || RANGES["7d"];
    const zone = await tz();
    const since = new Date(Date.now() - r.ms);
    const match = { createdAt: { $gte: since } };
    const prevMatch = { createdAt: { $gte: new Date(since.getTime() - r.ms), $lt: since } };
    const { out, format } = buckets(since, r.unit, zone);
    const [pageviews, visitors, sessions, newVisitors, dur, bounce, prevPv, prevV, seriesRows, pages, countries, regions, cities, referrers, devices, browsers, os, liveRows] = await Promise.all([
      Visit.countDocuments(match), distinctCount(match, "visitorId"), distinctCount(match, "sessionId"), distinctCount({ ...match, isNewVisitor: true }, "visitorId"),
      Visit.aggregate([{ $match: { ...match, durationSec: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: "$durationSec" } } }]),
      Visit.aggregate([{ $match: match }, { $group: { _id: "$sessionId", n: { $sum: 1 } } }, { $group: { _id: null, total: { $sum: 1 }, single: { $sum: { $cond: [{ $eq: ["$n", 1] }, 1, 0] } } } }]),
      Visit.countDocuments(prevMatch), distinctCount(prevMatch, "visitorId"),
      Visit.aggregate([{ $match: match }, { $group: { _id: { k: { $dateToString: { format, date: "$createdAt", timezone: zone } }, v: "$visitorId" }, n: { $sum: 1 } } }, { $group: { _id: "$_id.k", pageviews: { $sum: "$n" }, visitors: { $sum: 1 } } }]),
      Visit.aggregate([{ $match: match }, { $group: { _id: "$path", views: { $sum: 1 }, v: { $addToSet: "$visitorId" } } }, { $project: { _id: 0, path: "$_id", views: 1, visitors: { $size: "$v" } } }, { $sort: { views: -1 } }, { $limit: 20 }]),
      topBy(match, { code: "country", name: "countryName" }), topBy(match, { country: "country", region: "region" }), topBy(match, { country: "country", region: "region", city: "city" }),
      topBy(match, { host: "referrerHost" }), topBy(match, { name: "device" }, 5), topBy(match, { name: "browser" }, 8), topBy(match, { name: "os" }, 8),
      Visit.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 5 * 60000) } } }, { $sort: { createdAt: -1 } }, { $group: { _id: "$visitorId", path: { $first: "$path" }, country: { $first: "$country" }, city: { $first: "$city" }, device: { $first: "$device" }, at: { $first: "$createdAt" } } }, { $sort: { at: -1 } }, { $limit: 20 }]),
    ]);
    const byKey = new Map(seriesRows.map((s: any) => [s._id, s]));
    res.json({
      totals: { pageviews, visitors, sessions, newVisitors, avgDuration: dur[0]?.avg || 0, bounceRate: bounce[0]?.total ? (bounce[0].single / bounce[0].total) * 100 : 0 },
      previous: { pageviews: prevPv, visitors: prevV },
      series: out.map((b) => ({ label: b.label, pageviews: (byKey.get(b.key) as any)?.pageviews || 0, visitors: (byKey.get(b.key) as any)?.visitors || 0 })),
      pages, countries, regions, cities, referrers, devices, browsers, os,
      live: { count: liveRows.length, visitors: liveRows.map(({ _id, ...x }: any) => { void _id; return x; }) },
    });
  } catch (e) { next(e); }
}

function visitQuery(req: Request) {
  const r = RANGES[String(req.query.range)] || RANGES["30d"];
  const q: Record<string, unknown> = { createdAt: { $gte: new Date(Date.now() - r.ms) } };
  const s = String(req.query.q || "").trim().slice(0, 80);
  if (s) q.$or = ["path", "countryName", "city", "region", "referrerHost", "ip"].map((f) => ({ [f]: { $regex: escapeRe(s), $options: "i" } }));
  return q;
}
export async function visits(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Number(req.query.limit) || 25);
    const q = visitQuery(req);
    const [items, total] = await Promise.all([Visit.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Visit.countDocuments(q)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (e) { next(e); }
}
export async function exportVisits(req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await Visit.find(visitQuery(req)).sort({ createdAt: -1 }).limit(50000).lean();
    res.setHeader("Content-Type", "text/csv; charset=utf-8"); res.setHeader("Content-Disposition", 'attachment; filename="visits.csv"');
    res.send(toCsv(rows as any[], [["createdAt", "Time (UTC)"], ["path", "Page"], ["countryName", "Country"], ["region", "Region"], ["city", "City"], ["device", "Device"], ["browser", "Browser"], ["os", "OS"], ["referrerHost", "Referrer"], ["utmSource", "UTM source"], ["durationSec", "Seconds on page"], ["language", "Language"], ["ip", "IP"], ["visitorId", "Visitor"], ["isNewVisitor", "New visitor"]]));
  } catch (e) { next(e); }
}

/* ---------------------------------------------------------------- dashboard --- */
export async function counts(_req: Request, res: Response, next: NextFunction) {
  try { const [bookings, messages] = await Promise.all([Booking.countDocuments({ status: "pending" }), ContactSubmission.countDocuments({ status: "new" })]); res.json({ bookings, messages }); } catch (e) { next(e); }
}

export async function dashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    const zone = await tz();
    const today = todayIn(zone);
    const week = new Date(Date.now() - 7 * 864e5);
    const match = { createdAt: { $gte: week } };
    const { out, format } = buckets(week, "day", zone);
    const [pendingBookings, upcomingBookings, newMessages, subscribers, posts, projects, services, pages, upcoming, messages, visitors, pageviews, previousVisitors, seriesRows, countries, live] = await Promise.all([
      Booking.countDocuments({ status: "pending" }), Booking.countDocuments({ date: { $gte: today }, status: { $in: ["pending", "confirmed"] } }),
      ContactSubmission.countDocuments({ status: "new" }), Subscriber.countDocuments({ status: "active" }),
      Post.countDocuments(), Project.countDocuments(), Service.countDocuments(), Page.countDocuments(),
      Booking.find({ date: { $gte: today }, status: { $in: ["pending", "confirmed"] } }).sort({ date: 1, time: 1 }).limit(5).lean(),
      ContactSubmission.find().sort({ createdAt: -1 }).limit(5).lean(),
      distinctCount(match, "visitorId"), Visit.countDocuments(match), distinctCount({ createdAt: { $gte: new Date(week.getTime() - 7 * 864e5), $lt: week } }, "visitorId"),
      Visit.aggregate([{ $match: match }, { $group: { _id: { k: { $dateToString: { format, date: "$createdAt", timezone: zone } }, v: "$visitorId" }, n: { $sum: 1 } } }, { $group: { _id: "$_id.k", pageviews: { $sum: "$n" }, visitors: { $sum: 1 } } }]),
      topBy(match, { code: "country", name: "countryName" }, 6), distinctCount({ createdAt: { $gte: new Date(Date.now() - 5 * 60000) } }, "visitorId"),
    ]);
    const byKey = new Map(seriesRows.map((s: any) => [s._id, s]));
    res.json({
      counts: { pendingBookings, upcomingBookings, newMessages, subscribers, posts, projects, services, pages },
      analytics: { visitors, pageviews, previousVisitors, live, countries, series: out.map((b) => ({ label: b.label, pageviews: (byKey.get(b.key) as any)?.pageviews || 0, visitors: (byKey.get(b.key) as any)?.visitors || 0 })) },
      upcoming, messages,
    });
  } catch (e) { next(e); }
}
