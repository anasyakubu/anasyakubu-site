/**
 * Booking time maths. The same rules run on the server (server/src/utils/booking.ts),
 * which has the final say; this copy lets the calendar work instantly and offline.
 */
import type { Theme } from "./types";

type Cfg = Theme["booking"];

/** Minutes the zone is ahead of UTC at a given instant (e.g. +60 for Africa/Lagos). */
export function tzOffsetMinutes(tz: string, at: Date) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return (Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - at.getTime()) / 60000;
  } catch { return 0; }
}

/** "2026-05-04" + "14:30" in `tz` → the real instant. */
export function zonedToUtc(date: string, time: string, tz: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  return new Date(guess - tzOffsetMinutes(tz, new Date(guess)) * 60000);
}

/** Today's date (YYYY-MM-DD) in the business time zone. */
export function todayIn(tz: string, from = new Date()) {
  const shifted = new Date(from.getTime() + tzOffsetMinutes(tz, from) * 60000);
  return shifted.toISOString().slice(0, 10);
}

export const addDays = (date: string, n: number) => { const [y, m, d] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const weekday = (date: string) => { const [y, m, d] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export function isOpenDay(date: string, cfg: Cfg) {
  return (cfg.workingDays || []).includes(weekday(date)) && !(cfg.blockedDates || []).includes(date);
}

export function slotsFor(date: string, cfg: Cfg, taken: string[] = [], now = new Date()) {
  if (!isOpenDay(date, cfg)) return [];
  const step = Math.max(10, Number(cfg.slotMinutes) || 30);
  const earliest = now.getTime() + (Number(cfg.leadHours) || 0) * 3600000;
  const out: string[] = [];
  for (let t = (Number(cfg.startHour) || 9) * 60; t + step <= (Number(cfg.endHour) || 17) * 60; t += step) {
    const time = hhmm(t);
    if (taken.includes(time)) continue;
    if (zonedToUtc(date, time, cfg.timezone).getTime() < earliest) continue;
    out.push(time);
  }
  return out;
}

/** Bookable days from today, skipping closed days. */
export function bookableDays(cfg: Cfg, now = new Date()) {
  const start = todayIn(cfg.timezone, now);
  const days: string[] = [];
  for (let i = 0; i <= (Number(cfg.maxDaysAhead) || 45); i++) {
    const d = addDays(start, i);
    if (isOpenDay(d, cfg)) days.push(d);
  }
  return days;
}

export function fmtTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
export function fmtDay(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(undefined, { ...opts, timeZone: "UTC" });
}

/** A calendar file the guest can add to Google/Apple/Outlook calendars. */
export function icsFile(o: { title: string; description: string; start: Date; minutes: number; location?: string; uid: string }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(o.start.getTime() + o.minutes * 60000);
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daily Lab//Booking//EN", "BEGIN:VEVENT", `UID:${o.uid}`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(o.start)}`, `DTEND:${f(end)}`,
    `SUMMARY:${esc(o.title)}`, `DESCRIPTION:${esc(o.description)}`, o.location ? `LOCATION:${esc(o.location)}` : "", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
}
export function googleCalUrl(o: { title: string; description: string; start: Date; minutes: number; location?: string }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(o.start.getTime() + o.minutes * 60000);
  const q = new URLSearchParams({ action: "TEMPLATE", text: o.title, details: o.description, dates: `${f(o.start)}/${f(end)}`, ...(o.location ? { location: o.location } : {}) });
  return `https://calendar.google.com/calendar/render?${q}`;
}
