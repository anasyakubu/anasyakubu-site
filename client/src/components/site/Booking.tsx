import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { api, errMsg } from "../../lib/api";
import { cx } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { useList } from "../../content/collections";
import { bookableDays, fmtDay, fmtTime, googleCalUrl, icsFile, slotsFor, zonedToUtc } from "../../lib/booking";
import { Icon } from "../ui/Icon";
import { SmartLink } from "./ui";

interface Form { name: string; email: string; phone: string; company: string; meetingMode: string; budget: string; timeline: string; service: string; message: string }
const EMPTY: Form = { name: "", email: "", phone: "", company: "", meetingMode: "", budget: "", timeline: "", service: "", message: "" };
const STEPS = ["What you need", "Date & time", "Your details"];

/** Three-step online booking. Creates a booking in Admin → Bookings and emails both sides. */
export function BookingWizard({ only }: { only?: string[] }) {
  const { theme } = useTheme();
  const cfg = theme.booking;
  const services = useList("services");
  const types = useMemo(() => (cfg.types || []).filter((t) => !only?.length || only.includes(t.key)), [cfg.types, only]);
  const params = useMemo(() => new URLSearchParams(typeof window === "undefined" ? "" : window.location.search), []);
  const [step, setStep] = useState(0);
  const [type, setType] = useState(() => types.find((t) => t.key === params.get("type"))?.key || "");
  const days = useMemo(() => bookableDays(cfg), [cfg]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [form, setForm] = useState<Form>(() => ({ ...EMPTY, service: params.get("service") || "", meetingMode: cfg.meetingModes?.[0] || "" }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const t = types.find((x) => x.key === type);

  useEffect(() => { if (type && step === 0 && params.get("type")) setStep(1); /* deep link: /book?type=… */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!date && days.length) setDate(days[0]); }, [days, date]);
  useEffect(() => {
    if (!date) return;
    let alive = true;
    setSlots(null); setTime("");
    api.get<{ slots: string[] }>("/bookings/slots", { params: { date, type } })
      .then((r) => alive && setSlots(r.data.slots || []))
      .catch(() => alive && setSlots(slotsFor(date, cfg)));
    return () => { alive = false; };
  }, [date, type, cfg]);

  const go = (n: number) => { setStep(n); setError(""); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please add your name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setError("Please add a valid email so we can send the details.");
    setBusy(true); setError("");
    try {
      const r = await api.post<{ reference: string }>("/bookings", { ...form, type, date, time, timezone: cfg.timezone, source: window.location.pathname });
      setDone({ reference: r.data.reference }); go(3);
    } catch (err) {
      setError(errMsg(err));
      if (/no longer available|taken/i.test(errMsg(err))) { setStep(1); setSlots(null); api.get<{ slots: string[] }>("/bookings/slots", { params: { date, type } }).then((r) => setSlots(r.data.slots)).catch(() => {}); }
    } finally { setBusy(false); }
  };

  if (!cfg.enabled) {
    return <div className="dl-card p-10 text-center"><p className="text-lg font-semibold text-ink">Online booking is paused</p><p className="mt-2 text-sm text-zinc-500">Please <SmartLink href="/contact" className="font-semibold text-primary underline">send me a message</SmartLink> and I'll arrange a time.</p></div>;
  }

  const start = date && time ? zonedToUtc(date, time, cfg.timezone) : null;
  const localHint = start && Intl.DateTimeFormat().resolvedOptions().timeZone !== cfg.timezone ? start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "";

  return (
    <div ref={top} className="scroll-mt-28 overflow-hidden rounded-card bg-surface shadow-card">
      <div className="grid lg:grid-cols-[300px_1fr]">
        {/* Summary rail */}
        <aside className="relative m-2 rounded-[calc(var(--dl-radius)*.75)] bg-zinc-950 p-7 text-zinc-400">
          <div className="pointer-events-none absolute inset-0 dl-grid-dark opacity-70" />
          <div className="relative space-y-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500">{cfg.title}</p>
              <p className="mt-2 text-sm leading-relaxed">{cfg.intro}</p>
            </div>
            <ol className="space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className={cx("flex items-center gap-3 text-sm", i === step ? "text-white" : i < step || step === 3 ? "text-zinc-300" : "text-zinc-600")}>
                  <span className={cx("flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold", i < step || step === 3 ? "border-primary bg-primary text-white" : i === step ? "border-white text-white" : "border-zinc-700")}>
                    {i < step || step === 3 ? <Icon name="check" size={12} strokeWidth={3} /> : i + 1}
                  </span>{s}
                </li>
              ))}
            </ol>
            {t && (
              <div className="space-y-2.5 rounded-xl border border-white/10 bg-surface/5 p-4 text-[13px]">
                {t && <p className="flex items-center gap-2 text-white"><Icon name={t.icon} size={15} />{t.label}</p>}
                {t && <p className="flex items-center gap-2"><Icon name="clock" size={15} />{t.duration} minutes</p>}
                {date && step > 0 && <p className="flex items-center gap-2"><Icon name="calendar-days" size={15} />{fmtDay(date, { weekday: "long", day: "numeric", month: "long" })}</p>}
                {time && <p className="flex items-center gap-2"><Icon name="alarm-clock" size={15} />{fmtTime(time)} <span className="text-zinc-500">({cfg.timezone.split("/").pop()?.replace("_", " ")})</span></p>}
              </div>
            )}
          </div>
        </aside>

        <div className="p-6 sm:p-8 lg:p-10">
          {step === 0 && (
            <div className="animate-fade">
              <h3 className="text-xl">What would you like to book?</h3>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {types.map((x) => (
                  <button key={x.key} type="button" onClick={() => { setType(x.key); go(1); }}
                    className={cx("group flex items-start gap-3.5 rounded-[18px] border p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-sm", type === x.key ? "border-primary ring-4 ring-primary/10" : "border-zinc-200")}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-100 bg-zinc-50 text-ink transition group-hover:bg-ink group-hover:text-white"><Icon name={x.icon} size={18} /></span>
                    <span><span className="block text-sm font-semibold text-ink">{x.label}</span><span className="mt-1 block text-xs leading-relaxed text-zinc-500">{x.description}</span><span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400"><Icon name="clock" size={11} />{x.duration} min</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="animate-fade">
              <div className="flex items-center justify-between gap-3"><h3 className="text-xl">Pick a date & time</h3><button type="button" onClick={() => go(0)} className="text-xs font-semibold text-zinc-500 hover:text-ink">← Change</button></div>
              <div className="-mx-1 mt-6 flex snap-x gap-2 overflow-x-auto px-1 pb-2 scrollbar-hidden" role="listbox" aria-label="Choose a date">
                {days.map((d) => {
                  const [wd, rest] = [fmtDay(d, { weekday: "short" }), fmtDay(d, { day: "numeric" })];
                  return (
                    <button key={d} type="button" role="option" aria-selected={d === date} onClick={() => setDate(d)}
                      className={cx("flex w-[68px] shrink-0 snap-start flex-col items-center rounded-xl border py-3 transition", d === date ? "border-ink bg-ink text-white" : "border-zinc-200 hover:border-zinc-400")}>
                      <span className={cx("text-[11px] font-medium uppercase", d === date ? "text-zinc-400" : "text-zinc-400")}>{wd}</span>
                      <span className="text-lg font-bold">{rest}</span>
                      <span className={cx("text-[10px]", d === date ? "text-zinc-400" : "text-zinc-400")}>{fmtDay(d, { month: "short" })}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-5 text-xs text-zinc-500">Times shown in {cfg.timezone.replace("_", " ")}{localHint ? ` · ${fmtTime(time)} is ${localHint} your time` : ""}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {slots === null ? Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-zinc-100" />)
                  : slots.length === 0 ? <p className="col-span-full rounded-xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500">No times left on this day — try another date.</p>
                  : slots.map((s) => (
                    <button key={s} type="button" onClick={() => setTime(s)} className={cx("h-10 rounded-lg border text-sm font-medium transition", s === time ? "border-primary bg-primary text-white" : "border-zinc-200 text-zinc-700 hover:border-primary hover:text-primary")}>{fmtTime(s)}</button>
                  ))}
              </div>
              <div className="mt-8 flex justify-end"><button type="button" disabled={!time} onClick={() => go(2)} className="group dl-btn-primary">Continue<span className="dl-btn-chip"><Icon name="arrow-right" size={14} /></span></button></div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={submit} className="animate-fade" noValidate>
              <div className="flex items-center justify-between gap-3"><h3 className="text-xl">Your details</h3><button type="button" onClick={() => go(1)} className="text-xs font-semibold text-zinc-500 hover:text-ink">← Change time</button></div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div><label className="dl-label" htmlFor="b-name">Full name *</label><input id="b-name" className="dl-input" value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></div>
                <div><label className="dl-label" htmlFor="b-email">Email *</label><input id="b-email" type="email" className="dl-input" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></div>
                <div><label className="dl-label" htmlFor="b-phone">Phone / WhatsApp</label><input id="b-phone" className="dl-input" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></div>
                <div><label className="dl-label" htmlFor="b-company">Company</label><input id="b-company" className="dl-input" value={form.company} onChange={(e) => set("company", e.target.value)} autoComplete="organization" /></div>
                <div className="sm:col-span-2">
                  <span className="dl-label">How should we meet?</span>
                  <div className="flex flex-wrap gap-2">{(cfg.meetingModes || []).map((m) => <button key={m} type="button" onClick={() => set("meetingMode", m)} className={cx("rounded-full border px-3.5 py-1.5 text-xs font-medium transition", form.meetingMode === m ? "border-ink bg-ink text-white" : "border-zinc-200 text-zinc-600 hover:border-zinc-400")}>{m}</button>)}</div>
                </div>
                {type !== "consultation" && type !== "product-demo" && (<>
                  <div><label className="dl-label" htmlFor="b-budget">Budget</label><select id="b-budget" className="dl-input" value={form.budget} onChange={(e) => set("budget", e.target.value)}><option value="">Select…</option>{cfg.budgets.map((b) => <option key={b}>{b}</option>)}</select></div>
                  <div><label className="dl-label" htmlFor="b-timeline">Timeline</label><select id="b-timeline" className="dl-input" value={form.timeline} onChange={(e) => set("timeline", e.target.value)}><option value="">Select…</option>{cfg.timelines.map((b) => <option key={b}>{b}</option>)}</select></div>
                </>)}
                {!!services?.length && type !== "product-demo" && (
                  <div className="sm:col-span-2"><label className="dl-label" htmlFor="b-service">Related service (optional)</label><select id="b-service" className="dl-input" value={form.service} onChange={(e) => set("service", e.target.value)}><option value="">—</option>{services.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></div>
                )}
                <div className="sm:col-span-2"><label className="dl-label" htmlFor="b-msg">{type === "product-demo" ? "Which product, and anything we should know?" : "Tell me a little about your project"}</label><textarea id="b-msg" rows={4} className="dl-input resize-y" value={form.message} onChange={(e) => set("message", e.target.value)} /></div>
              </div>
              {error && <p className="mt-4 rounded-[14px] bg-rose/10 px-4 py-3 text-sm text-wine dark:text-rose">{error}</p>}
              <div className="mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-zinc-400">I'll only use your details to arrange this meeting.</p>
                <button type="submit" disabled={busy} className="dl-btn-brand">{busy ? <><Icon name="loader-circle" size={14} className="animate-spin" />Booking…</> : <><Icon name="calendar-check" size={15} />Confirm booking</>}</button>
              </div>
            </form>
          )}

          {step === 3 && done && start && t && (
            <div className="animate-pop py-4 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="check" size={26} strokeWidth={2.5} /></span>
              <h3 className="mt-6 text-2xl">{cfg.successTitle}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-500">{cfg.successMessage}</p>
              <div className="mx-auto mt-6 inline-grid gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-6 py-4 text-sm">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Reference</span>
                <span className="font-mono text-lg font-bold text-ink">{done.reference}</span>
                <span className="text-zinc-600">{t.label} · {fmtDay(date, { weekday: "long", day: "numeric", month: "long" })} · {fmtTime(time)}</span>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <a className="dl-btn-secondary" target="_blank" rel="noreferrer" href={googleCalUrl({ title: `${t.label} — ${theme.siteName}`, description: `Booking ${done.reference}`, start, minutes: t.duration, location: form.meetingMode })}><Icon name="calendar-plus" size={15} />Google Calendar</a>
                <a className="dl-btn-secondary" download={`${done.reference}.ics`} href={`data:text/calendar;charset=utf-8,${encodeURIComponent(icsFile({ title: `${t.label} — ${theme.siteName}`, description: `Booking ${done.reference}`, start, minutes: t.duration, location: form.meetingMode, uid: `${done.reference}@dailylab` }))}`}><Icon name="download" size={15} />Apple / Outlook (.ics)</a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
