/**
 * Booking time maths (a copy of client/src/lib/booking.ts). The server has the final say on availability.
 */
export interface Cfg { timezone: string; workingDays: number[]; startHour: number; endHour: number; slotMinutes: number; leadHours: number; maxDaysAhead: number; blockedDates: string[] }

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
