import type { Request, Response, NextFunction } from "express";
import { ContactSubmission } from "../models/ContactSubmission.js";
import { Booking, Subscriber } from "../models/Inbox.js";
import { ThemeSettings } from "../models/ThemeSettings.js";
import { env } from "../config/env.js";
import { notifyMessage, notifyBooking, bookingStatusEmail } from "../services/email.js";
import { clip, isEmail, toCsv } from "../utils/misc.js";
import { clientIp } from "../utils/geo.js";
import { slotsFor, zonedToUtc, bookableDays, type Cfg } from "../utils/booking.js";

/** Booking settings (theme overrides merged over these defaults). */
const DEFAULT_BOOKING = {
  enabled: true, timezone: "Africa/Lagos", workingDays: [1, 2, 3, 4, 5], startHour: 10, endHour: 18, slotMinutes: 30, leadHours: 12, maxDaysAhead: 30, blockedDates: [] as string[],
  types: [
    { key: "intro", label: "Intro call", duration: 20 }, { key: "project", label: "Project consultation", duration: 45 },
    { key: "api-review", label: "API & architecture review", duration: 45 }, { key: "cloud", label: "Cloud & deployment help", duration: 30 },
    { key: "mentoring", label: "Mentoring session", duration: 30 },
  ],
};
async function settings() {
  const t: any = await ThemeSettings.findOne({ singleton: "theme" }).lean();
  const booking = { ...DEFAULT_BOOKING, ...(t?.booking || {}) };
  return { site: t?.siteName || "Anas Yakubu", notify: t?.contactInfo?.email || env.contactRecipient || "", siteUrl: (env.clientUrls[0] || "").replace(/\/+$/, ""), booking };
}

/* --------------------------------------------------------------- messages --- */
export async function submitMessage(req: Request, res: Response, next: NextFunction) {
  try {
    const b = req.body || {};
    if (b.website) return res.status(201).json({ ok: true }); // honeypot: pretend success for bots
    const m = { name: clip(b.name, 120), email: clip(b.email, 160).toLowerCase(), phone: clip(b.phone, 40), company: clip(b.company, 120), subject: clip(b.subject, 160), service: clip(b.service, 120), budget: clip(b.budget, 60), message: clip(b.message, 5000) };
    if (!m.name || !m.message) return res.status(400).json({ error: "Please add your name and a message." });
    if (!isEmail(m.email)) return res.status(400).json({ error: "Please add a valid email address." });
    const doc = await ContactSubmission.create({ ...m, ip: clientIp(req) });
    settings().then((s) => notifyMessage(m, s)).catch(() => {});
    res.status(201).json({ ok: true, id: doc._id });
  } catch (e) { next(e); }
}

/* ---------------------------------------------------------------- bookings --- */
async function taken(date: string) {
  return (await Booking.find({ date, status: { $in: ["pending", "confirmed"] } }).select("time").lean()).map((b: any) => b.time as string);
}

export async function bookingSlots(req: Request, res: Response, next: NextFunction) {
  try {
    const { booking } = await settings();
    const date = String(req.query.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: "Invalid date" });
    const slots = booking.enabled && bookableDays(booking as Cfg).includes(date) ? slotsFor(date, booking as Cfg, await taken(date)) : [];
    res.set("Cache-Control", "no-store").json({ date, timezone: booking.timezone, slots });
  } catch (e) { next(e); }
}

const ref = () => `DL-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

export async function createBooking(req: Request, res: Response, next: NextFunction) {
  try {
    const s = await settings();
    const cfg = s.booking;
    if (!cfg.enabled) return res.status(400).json({ error: "Online booking is paused. Please send us a message instead." });
    const b = req.body || {};
    const type = (cfg.types as any[]).find((t) => t.key === b.type);
    if (!type) return res.status(400).json({ error: "Please choose what you'd like to book." });
    const date = String(b.date || ""), time = String(b.time || "");
    const data = { name: clip(b.name, 120), email: clip(b.email, 160).toLowerCase(), phone: clip(b.phone, 40), company: clip(b.company, 120), meetingMode: clip(b.meetingMode, 60), budget: clip(b.budget, 60), timeline: clip(b.timeline, 60), service: clip(b.service, 120), message: clip(b.message, 4000), source: clip(b.source, 200) };
    if (!data.name) return res.status(400).json({ error: "Please add your name." });
    if (!isEmail(data.email)) return res.status(400).json({ error: "Please add a valid email address." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return res.status(400).json({ error: "Please pick a date and time." });
    if (!bookableDays(cfg as Cfg).includes(date) || !slotsFor(date, cfg as Cfg, await taken(date)).includes(time)) return res.status(409).json({ error: "Sorry — that time is no longer available. Please pick another." });
    if (await Booking.countDocuments({ email: data.email, status: "pending", startsAt: { $gte: new Date() } }) >= 3) return res.status(429).json({ error: "You already have several pending bookings. We'll be in touch soon." });
    const booking = await Booking.create({
      ...data, reference: ref(), type: type.key, typeLabel: type.label, durationMinutes: Number(type.duration) || 30,
      date, time, timezone: cfg.timezone, startsAt: zonedToUtc(date, time, cfg.timezone), ip: clientIp(req),
    });
    notifyBooking(booking.toObject() as any, s).catch(() => {});
    res.status(201).json({ ok: true, reference: booking.reference });
  } catch (e) { next(e); }
}

export async function updateBooking(req: Request, res: Response, next: NextFunction) {
  try {
    const b = req.body || {};
    const set: Record<string, unknown> = {};
    if (typeof b.adminNotes === "string") set.adminNotes = clip(b.adminNotes, 5000);
    if (typeof b.meetingLink === "string") set.meetingLink = /^\s*javascript:/i.test(b.meetingLink) ? "" : clip(b.meetingLink, 500);
    const prev: any = await Booking.findById(req.params.id).lean();
    if (!prev) return res.status(404).json({ error: "Not found" });
    if (["pending", "confirmed", "completed", "cancelled"].includes(b.status)) set.status = b.status;
    const booking: any = await Booking.findByIdAndUpdate(req.params.id, { $set: set }, { new: true }).lean();
    if (b.notify && set.status && set.status !== prev.status && (set.status === "confirmed" || set.status === "cancelled")) {
      settings().then((s) => bookingStatusEmail(booking, set.status as "confirmed" | "cancelled", s)).catch(() => {});
    }
    res.json(booking);
  } catch (e) { next(e); }
}

/* ------------------------------------------------------------ subscribers --- */
export async function subscribe(req: Request, res: Response, next: NextFunction) {
  try {
    const email = clip(req.body?.email, 160).toLowerCase();
    if (!isEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });
    await Subscriber.updateOne({ email }, { $set: { status: "active" }, $setOnInsert: { email, source: clip(req.body?.source, 40) || "website" } }, { upsert: true });
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
}

/* ------------------------------------------------------------------ exports --- */
function csv(res: Response, name: string, body: string) { res.setHeader("Content-Type", "text/csv; charset=utf-8"); res.setHeader("Content-Disposition", `attachment; filename="${name}"`); res.send(body); }
export async function exportBookings(_req: Request, res: Response, next: NextFunction) {
  try { csv(res, "bookings.csv", toCsv(await Booking.find().sort({ startsAt: -1 }).lean() as any[], [["reference", "Reference"], ["status", "Status"], ["typeLabel", "Type"], ["date", "Date"], ["time", "Time"], ["timezone", "Time zone"], ["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["company", "Company"], ["meetingMode", "Meeting"], ["budget", "Budget"], ["timeline", "Timeline"], ["service", "Service"], ["message", "Message"], ["meetingLink", "Meeting link"], ["createdAt", "Booked at"]])); } catch (e) { next(e); }
}
export async function exportMessages(_req: Request, res: Response, next: NextFunction) {
  try { csv(res, "messages.csv", toCsv(await ContactSubmission.find().sort({ createdAt: -1 }).lean() as any[], [["createdAt", "Date"], ["status", "Status"], ["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["company", "Company"], ["subject", "Subject"], ["budget", "Budget"], ["message", "Message"]])); } catch (e) { next(e); }
}
export async function exportSubscribers(_req: Request, res: Response, next: NextFunction) {
  try { csv(res, "subscribers.csv", toCsv(await Subscriber.find().sort({ createdAt: -1 }).lean() as any[], [["email", "Email"], ["status", "Status"], ["source", "Source"], ["createdAt", "Joined"]])); } catch (e) { next(e); }
}
