import nodemailer from "nodemailer";
import { env } from "../config/env.js";

function transporter() {
  if (!env.smtp.host) return null;
  return nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465, auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined });
}

export async function send(to: string, subject: string, html: string, opts: { replyTo?: string; ics?: string } = {}) {
  const t = transporter();
  if (!t || !to) { console.log(`[email skipped — SMTP not configured] to=${to} subject=${subject}`); return; }
  try {
    await t.sendMail({ from: env.smtp.from, to, subject, html, replyTo: opts.replyTo, ...(opts.ics ? { icalEvent: { method: "REQUEST", content: opts.ics } } : {}) });
  } catch (err) { console.error("Email send failed:", err); }
}

const esc = (s: unknown) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c] as string));
const row = (label: string, value?: string) => (value ? `<tr><td style="padding:7px 18px 7px 0;color:#71717a;font-size:13px;white-space:nowrap">${label}</td><td style="padding:7px 0;color:#09090b;font-size:14px">${esc(value)}</td></tr>` : "");
const btn = (href: string, label: string) => `<a href="${esc(href)}" style="display:inline-block;background:#09090b;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:9px">${esc(label)}</a>`;

/** Clean, portfolio-styled wrapper for every email. */
export function layout(site: string, title: string, body: string, accent = "") {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;padding:32px 12px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto">
    <p style="margin:0 0 16px;font-size:15px;font-weight:700;letter-spacing:-.02em;color:#09090b">${esc(site)}</p>
    <div style="background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:32px">
      <h1 style="margin:0 0 6px;font-size:22px;letter-spacing:-.02em;color:#09090b">${esc(title)}${accent ? ` <span style="font-family:Georgia,serif;font-style:italic;font-weight:400;color:#0F5B31">${esc(accent)}</span>` : ""}</h1>
      ${body}
    </div>
    <p style="margin:16px 0 0;font-size:12px;color:#a1a1aa">Sent by ${esc(site)} · ${esc(env.clientUrls[0] || "")}</p>
  </div></body></html>`;
}

interface Ctx { site: string; notify: string; siteUrl: string }

export async function notifyMessage(m: { name: string; email: string; phone?: string; company?: string; subject?: string; budget?: string; message: string }, ctx: Ctx) {
  await send(ctx.notify || env.contactRecipient, `New message: ${m.subject || "Website enquiry"} — ${m.name}`,
    layout(ctx.site, "New message", `
      <table style="border-collapse:collapse;margin:16px 0">${row("From", m.name)}${row("Email", m.email)}${row("Phone", m.phone)}${row("Company", m.company)}${row("Subject", m.subject)}${row("Budget", m.budget)}</table>
      <p style="white-space:pre-wrap;font-size:14px;line-height:1.7;color:#3f3f46;border-top:1px solid #f4f4f5;padding-top:16px">${esc(m.message)}</p>
      <p style="margin-top:24px">${btn(`${ctx.siteUrl}/admin/messages`, "Open in the admin")}</p>`), { replyTo: m.email });
}

export interface BookingMail { reference: string; typeLabel: string; date: string; time: string; timezone: string; durationMinutes: number; meetingMode: string; name: string; email: string; phone?: string; company?: string; budget?: string; timeline?: string; message?: string; meetingLink?: string; startsAt?: Date; _id?: unknown }
const when = (b: BookingMail) => {
  const [y, m, d] = b.date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const [h, mi] = b.time.split(":").map(Number);
  return `${day}, ${((h + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${h < 12 ? "am" : "pm"} (${b.timezone})`;
};

export function bookingIcs(b: BookingMail, site: string) {
  if (!b.startsAt) return "";
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(b.startsAt.getTime() + b.durationMinutes * 60000);
  const e = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Anas Yakubu//Booking//EN", "METHOD:REQUEST", "BEGIN:VEVENT", `UID:${b.reference}@anasyakubu`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(b.startsAt)}`, `DTEND:${f(end)}`, `SUMMARY:${e(`${b.typeLabel} — ${site}`)}`, `DESCRIPTION:${e(`Booking ${b.reference}${b.meetingLink ? `\nJoin: ${b.meetingLink}` : ""}`)}`,
    `LOCATION:${e(b.meetingLink || b.meetingMode)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

export async function notifyBooking(b: BookingMail, ctx: Ctx) {
  const details = `<table style="border-collapse:collapse;margin:16px 0">${row("What", b.typeLabel)}${row("When", when(b))}${row("Length", `${b.durationMinutes} minutes`)}${row("Meeting", b.meetingMode)}${row("Reference", b.reference)}</table>`;
  await send(ctx.notify || env.contactRecipient, `New booking: ${b.typeLabel} — ${b.name} (${b.date} ${b.time})`,
    layout(ctx.site, "New booking", `${details}
      <table style="border-collapse:collapse;margin:0 0 16px">${row("Name", b.name)}${row("Email", b.email)}${row("Phone", b.phone)}${row("Company", b.company)}${row("Budget", b.budget)}${row("Timeline", b.timeline)}</table>
      ${b.message ? `<p style="white-space:pre-wrap;font-size:14px;line-height:1.7;color:#3f3f46;border-top:1px solid #f4f4f5;padding-top:16px">${esc(b.message)}</p>` : ""}
      <p style="margin-top:24px">${btn(`${ctx.siteUrl}/admin/bookings`, "Confirm in the admin")}</p>`), { replyTo: b.email });
  await send(b.email, `We've received your booking — ${b.reference}`,
    layout(ctx.site, `Thanks, ${b.name.split(" ")[0]}.`, `
      <p style="font-size:14px;line-height:1.7;color:#3f3f46">Your booking request is in. We'll confirm shortly and send the meeting details.</p>${details}
      <p style="font-size:13px;color:#71717a">Need to change something? Just reply to this email.</p>`, ""), { ics: bookingIcs(b, ctx.site) });
}

export async function bookingStatusEmail(b: BookingMail, status: "confirmed" | "cancelled", ctx: Ctx) {
  if (status === "confirmed") {
    await send(b.email, `Confirmed: ${b.typeLabel} on ${b.date} — ${b.reference}`,
      layout(ctx.site, "You're confirmed.", `
        <table style="border-collapse:collapse;margin:16px 0">${row("What", b.typeLabel)}${row("When", when(b))}${row("Meeting", b.meetingMode)}${row("Reference", b.reference)}</table>
        ${b.meetingLink ? `<p style="margin:20px 0">${btn(b.meetingLink, "Join the meeting")}</p><p style="font-size:12px;color:#a1a1aa;word-break:break-all">${esc(b.meetingLink)}</p>` : ""}
        <p style="font-size:14px;line-height:1.7;color:#3f3f46">We're looking forward to speaking with you.</p>`), { ics: bookingIcs(b, ctx.site) });
  } else {
    await send(b.email, `Your booking ${b.reference} has been cancelled`,
      layout(ctx.site, "Booking cancelled", `<p style="font-size:14px;line-height:1.7;color:#3f3f46">Your ${esc(b.typeLabel.toLowerCase())} on ${esc(when(b))} has been cancelled. If this is unexpected, reply to this email or book a new time.</p>
        <p style="margin-top:20px">${btn(`${ctx.siteUrl}/book`, "Book a new time")}</p>`));
  }
}
