import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck, Download, Mail, Phone, Building2, Video, Trash2, Search, X, Clock, Wallet, Timer, Copy } from "lucide-react";
import { api, errMsg } from "../../lib/api";
import type { Booking, BookingStatus } from "../../lib/types";
import { cx, telHref } from "../../lib/utils";
import { fmtDay, fmtTime, todayIn } from "../../lib/booking";
import { useTheme } from "../../theme/ThemeContext";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Btn, Card, Empty, Field, TextArea, TextInput, Toggle } from "../components/fields";
import { ConfirmDelete } from "../components/Modal";
import { useCrud } from "../components/useCrud";
import { downloadCsv, timeAgo } from "../components/charts";

const TONE = { pending: "amber", confirmed: "green", completed: "slate", cancelled: "red" } as const;
const TABS: [string, string][] = [["upcoming", "Upcoming"], ["pending", "To confirm"], ["past", "Past"], ["cancelled", "Cancelled"], ["all", "All"]];

export default function Bookings() {
  const crud = useCrud<Booking>("/admin/bookings");
  const { theme } = useTheme();
  const today = todayIn(theme.booking.timezone);
  const [tab, setTab] = useState("upcoming");
  const [sel, setSel] = useState<Booking | null>(null);
  const [del, setDel] = useState<Booking | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("open");
    if (id && crud.items.length && !sel) { const b = crud.items.find((x) => x._id === id); if (b) setSel(b); }
  }, [crud.items, sel]);

  const list = useMemo(() => {
    const f = crud.items.filter((b) => tab === "all" ? true : tab === "pending" ? b.status === "pending" : tab === "cancelled" ? b.status === "cancelled"
      : tab === "past" ? b.date < today && b.status !== "cancelled" : b.date >= today && b.status !== "cancelled" && b.status !== "completed");
    return f.sort((a, b) => (tab === "past" || tab === "all" ? -1 : 1) * `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  }, [crud.items, tab, today]);
  const groups = useMemo(() => { const m = new Map<string, Booking[]>(); list.forEach((b) => m.set(b.date, [...(m.get(b.date) || []), b])); return [...m.entries()]; }, [list]);
  const count = (k: string) => crud.items.filter((b) => k === "pending" ? b.status === "pending" : k === "upcoming" ? b.date >= today && b.status !== "cancelled" && b.status !== "completed" : false).length;

  return (
    <div>
      <PageHeader eyebrow="Inbox" title="Bookings" description="Consultations, project calls and demos booked on the website. Confirming sends the client an email with the meeting link."
        actions={<Btn variant="ghost" onClick={() => downloadCsv("/admin/bookings/export.csv", "bookings.csv").catch((e) => toast.error(errMsg(e)))}><Download size={15} />Export CSV</Btn>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-lg bg-zinc-100 p-1">
          {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("rounded-md px-3 py-1.5 text-[13px] font-semibold transition", tab === k ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-500 hover:text-zinc-800")}>{l}{(k === "pending" || k === "upcoming") && count(k) > 0 && <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[10px] text-white">{count(k)}</span>}</button>)}
        </div>
        <label className="relative w-full sm:w-64"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" /><TextInput className="!pl-9" placeholder="Search name, email, reference…" value={crud.search} onChange={(e) => crud.setSearch(e.target.value)} /></label>
      </div>
      {crud.loading && !crud.items.length ? <Card className="p-10 text-center text-sm text-zinc-400">Loading…</Card>
        : !list.length ? <Card><Empty icon={<CalendarCheck size={20} />} title="No bookings here" text="New bookings from the website appear here instantly and are emailed to you." /></Card>
        : (
          <div className="space-y-6">
            {groups.map(([date, items]) => (
              <div key={date}>
                <p className="mb-2 text-xs font-semibold text-zinc-400">{date === today ? "Today" : fmtDay(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                <Card className="divide-y divide-zinc-100">
                  {items.map((b) => (
                    <button key={b._id} onClick={() => setSel(b)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-zinc-50/70">
                      <span className="w-16 shrink-0 text-sm font-semibold tabular-nums text-zinc-900">{fmtTime(b.time)}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate font-heading text-[16px] tracking-[-.02em] text-ink">{b.name}{b.company && <span className="font-normal text-zinc-400"> · {b.company}</span>}</span><span className="block truncate text-xs text-zinc-500">{b.typeLabel} · {b.durationMinutes} min · {b.meetingMode}</span></span>
                      <span className="hidden font-mono text-[11px] text-zinc-400 sm:block">{b.reference}</span>
                      <Badge tone={TONE[b.status]}>{b.status}</Badge>
                    </button>
                  ))}
                </Card>
              </div>
            ))}
          </div>
        )}
      {sel && <BookingDrawer b={sel} onClose={() => setSel(null)} onSaved={(nb) => { setSel(nb); crud.reload(); }} onDelete={() => setDel(sel)} />}
      <ConfirmDelete open={!!del} onClose={() => setDel(null)} what="booking" onConfirm={async () => { try { await crud.remove(del!._id); setSel(null); toast.success("Booking deleted"); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}

function BookingDrawer({ b, onClose, onSaved, onDelete }: { b: Booking; onClose: () => void; onSaved: (b: Booking) => void; onDelete: () => void }) {
  const [link, setLink] = useState(b.meetingLink || "");
  const [notes, setNotes] = useState(b.adminNotes || "");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setLink(b.meetingLink || ""); setNotes(b.adminNotes || ""); }, [b]);
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose]);
  const save = async (status?: BookingStatus) => {
    setBusy(true);
    try {
      const r = await api.patch<Booking>(`/admin/bookings/${b._id}`, { meetingLink: link, adminNotes: notes, ...(status ? { status, notify } : {}) });
      onSaved(r.data);
      toast.success(status === "confirmed" ? (notify ? "Confirmed — the client has been emailed" : "Confirmed") : status === "cancelled" ? "Booking cancelled" : "Saved");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const row = (icon: React.ReactNode, label: string, value?: React.ReactNode) => value ? <div className="flex items-start gap-3 py-2"><span className="mt-0.5 text-zinc-400">{icon}</span><div><p className="text-[11px] text-zinc-400">{label}</p><div className="text-sm text-zinc-800">{value}</div></div></div> : null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 animate-fade bg-zinc-950/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md animate-[rise_.35s_cubic-bezier(.22,1,.36,1)] flex-col bg-white shadow-2xl" role="dialog" aria-label={`Booking ${b.reference}`}>
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 p-5">
          <div><div className="flex items-center gap-2"><Badge tone={TONE[b.status]}>{b.status}</Badge><button onClick={() => { navigator.clipboard?.writeText(b.reference); toast.success("Reference copied"); }} className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400 hover:text-zinc-700">{b.reference}<Copy size={11} /></button></div><h2 className="mt-2 font-heading text-lg tracking-[-.025em] text-zinc-950">{b.name}</h2><p className="text-sm text-zinc-500">{b.typeLabel}</p></div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="rounded-2xl shadow-inset bg-zinc-50 p-4">
            <p className="font-heading text-2xl tracking-[-.025em] tracking-tight text-zinc-950">{fmtTime(b.time)}</p>
            <p className="text-sm text-zinc-600">{fmtDay(b.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="mt-1 text-xs text-zinc-400">{b.durationMinutes} minutes · {b.timezone} · booked {timeAgo(b.createdAt)}</p>
          </div>
          <div className="divide-y divide-zinc-100">
            {row(<Mail size={15} />, "Email", <a href={`mailto:${b.email}?subject=${encodeURIComponent(`Your booking ${b.reference}`)}`} className="text-primary hover:underline">{b.email}</a>)}
            {row(<Phone size={15} />, "Phone", b.phone && <a href={telHref(b.phone)} className="text-primary hover:underline">{b.phone}</a>)}
            {row(<Building2 size={15} />, "Company", b.company)}
            {row(<Video size={15} />, "Meeting", b.meetingMode)}
            {row(<Wallet size={15} />, "Budget", b.budget)}
            {row(<Timer size={15} />, "Timeline", b.timeline)}
            {row(<Clock size={15} />, "Related service", b.service)}
          </div>
          {b.message && <div><p className="mb-1.5 text-[11px] text-zinc-400">Message</p><p className="whitespace-pre-wrap rounded-2xl shadow-inset p-4 text-sm leading-relaxed text-zinc-700">{b.message}</p></div>}
          <Field label="Meeting link" hint="Google Meet / Zoom link — included in the confirmation email"><TextInput value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet.google.com/…" /></Field>
          <Field label="Private notes"><TextArea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Only visible to your team" /></Field>
          <Toggle checked={notify} onChange={setNotify} label="Email the client when I confirm or cancel" />
        </div>
        <div className="space-y-2 border-t border-zinc-100 p-5">
          <div className="grid grid-cols-2 gap-2">
            {b.status !== "confirmed" && b.status !== "completed" && <Btn variant="brand" disabled={busy} onClick={() => save("confirmed")}>Confirm booking</Btn>}
            {b.status === "confirmed" && <Btn disabled={busy} onClick={() => save("completed")}>Mark completed</Btn>}
            <Btn variant="ghost" disabled={busy} onClick={() => save()}>Save notes</Btn>
          </div>
          <div className="flex items-center justify-between pt-1">
            {b.status !== "cancelled" ? <button disabled={busy} onClick={() => save("cancelled")} className="text-xs font-semibold text-zinc-500 hover:text-red-600">Cancel booking</button> : <button disabled={busy} onClick={() => save("pending")} className="text-xs font-semibold text-zinc-500 hover:text-zinc-900">Reopen</button>}
            <button onClick={onDelete} className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-red-600"><Trash2 size={12} />Delete</button>
          </div>
        </div>
      </aside>
    </div>
  );
}
