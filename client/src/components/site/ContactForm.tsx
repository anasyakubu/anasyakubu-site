import { useState, type FormEvent } from "react";
import { api, errMsg } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";

const EMPTY = { name: "", email: "", phone: "", company: "", subject: "", budget: "", message: "", website: "" };

/** Message form → Admin → Messages (+ email notification). `website` is a hidden honeypot. */
export function ContactForm({ title }: { title?: string }) {
  const { theme } = useTheme();
  const [f, setF] = useState({ ...EMPTY, subject: theme.contactSubjects?.[0] || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof EMPTY, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.message.trim()) return setError("Please add your name and a message.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setError("Please add a valid email address.");
    setBusy(true); setError("");
    try { await api.post("/contact", f); setSent(true); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper"><Icon name="check" size={22} strokeWidth={2.2} /></span>
        <p className="mt-5 font-heading text-2xl font-medium tracking-[-0.03em] text-ink">Message sent</p>
        <p className="mt-2 max-w-sm text-sm text-zinc-500">Thanks, {f.name.split(" ")[0]} — I'll reply to {f.email} as soon as I can.</p>
        <button type="button" onClick={() => { setSent(false); setF({ ...EMPTY, subject: theme.contactSubjects?.[0] || "" }); }} className="dl-link mt-6 text-sm font-medium text-ink">Send another message</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      {title && <p className="mb-6 text-lg font-bold text-ink">{title}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="dl-label" htmlFor="c-name">Name *</label><input id="c-name" className="dl-input" value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></div>
        <div><label className="dl-label" htmlFor="c-email">Email *</label><input id="c-email" type="email" className="dl-input" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></div>
        <div><label className="dl-label" htmlFor="c-phone">Phone</label><input id="c-phone" className="dl-input" value={f.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></div>
        <div><label className="dl-label" htmlFor="c-company">Company</label><input id="c-company" className="dl-input" value={f.company} onChange={(e) => set("company", e.target.value)} autoComplete="organization" /></div>
        <div><label className="dl-label" htmlFor="c-subject">Subject</label><select id="c-subject" className="dl-input" value={f.subject} onChange={(e) => set("subject", e.target.value)}>{(theme.contactSubjects || []).map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label className="dl-label" htmlFor="c-budget">Budget (optional)</label><select id="c-budget" className="dl-input" value={f.budget} onChange={(e) => set("budget", e.target.value)}><option value="">—</option>{(theme.booking?.budgets || []).map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="dl-label" htmlFor="c-msg">Message *</label><textarea id="c-msg" rows={5} className="dl-input resize-y" value={f.message} onChange={(e) => set("message", e.target.value)} /></div>
        <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.website} onChange={(e) => set("website", e.target.value)} />
      </div>
      {error && <p className="mt-4 rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-wine dark:text-rose">{error}</p>}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-zinc-400">I usually reply within a working day.</p>
        <button type="submit" disabled={busy} className="group dl-btn-primary">{busy ? "Sending…" : <>Send message<span className="dl-btn-chip"><Icon name="send" size={14} /></span></>}</button>
      </div>
    </form>
  );
}
