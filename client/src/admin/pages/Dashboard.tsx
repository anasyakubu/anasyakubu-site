import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarCheck, Eye, Inbox, Users, Newspaper, Briefcase, FileText, Palette, Check } from "lucide-react";
import { api } from "../../lib/api";
import type { Booking, Message } from "../../lib/types";
import { useAdminAuth } from "../components/auth";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Card, Panel, Stat } from "../components/fields";
import { AreaChart, BarList, flag, fmtNum, timeAgo } from "../components/charts";
import { COLLECTIONS } from "../collections";
import { fmtDay, fmtTime } from "../../lib/booking";
import { cx } from "../../lib/utils";

interface Dash {
  counts: { pendingBookings: number; upcomingBookings: number; newMessages: number; subscribers: number; posts: number; projects: number; services: number; pages: number };
  analytics: { visitors: number; pageviews: number; previousVisitors: number; series: { label: string; pageviews: number; visitors: number }[]; countries: { code: string; name: string; visitors: number }[]; live: number };
  upcoming: Booking[];
  messages: Message[];
}
type Gap = { id: string; title: string; kind: string; to: string };

const STATUS_TONE = { pending: "amber", confirmed: "green", completed: "slate", cancelled: "red" } as const;

/** Published content whose search description is missing (Google then guesses one). */
async function searchGaps(): Promise<{ total: number; gaps: Gap[] }> {
  const get = (p: string) => api.get(p).then((r) => (r.data.items || []) as any[]).catch(() => []);
  const [pages, ...lists] = await Promise.all([get("/admin/pages"), ...["posts", "projects", "services"].map((k) => get(`/admin/${k}?limit=200`))]);
  const gaps: Gap[] = [];
  let total = 0;
  for (const p of pages.filter((x) => x.isPublished)) {
    total++;
    if (!p.seo?.description?.trim()) gaps.push({ id: p._id, title: p.title, kind: "Page", to: `/admin/pages/${p._id}` });
  }
  ["posts", "projects", "services"].forEach((k, i) => {
    const c = COLLECTIONS[k];
    for (const x of lists[i].filter((x) => x[c.publish.key] === c.publish.on)) {
      total++;
      if (!x.seo?.description?.trim() && !(x.excerpt || x.summary || "").trim()) gaps.push({ id: x._id, title: x[c.titleKey], kind: c.singular.charAt(0).toUpperCase() + c.singular.slice(1), to: `/admin/${k}/${x._id}` });
    }
  });
  return { total, gaps };
}

export default function Dashboard() {
  const { user } = useAdminAuth();
  const [d, setD] = useState<Dash | null>(null);
  const [seo, setSeo] = useState<{ total: number; gaps: Gap[] } | null>(null);
  useEffect(() => {
    api.get<Dash>("/admin/dashboard").then((r) => setD(r.data)).catch(() => {});
    searchGaps().then(setSeo);
  }, []);
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const a = d?.analytics;
  const trend = a && a.previousVisitors ? ((a.visitors - a.previousVisitors) / a.previousVisitors) * 100 : null;
  const quick = [
    { to: "/admin/posts/new", label: "Write a post", icon: Newspaper }, { to: "/admin/projects/new", label: "Add a project", icon: Briefcase },
    { to: "/admin/pages", label: "Edit pages", icon: FileText }, { to: "/admin/theme", label: "Design & settings", icon: Palette },
  ];
  const ready = seo && seo.total ? Math.round(((seo.total - seo.gaps.length) / seo.total) * 100) : null;

  return (
    <div>
      <PageHeader eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} title={`${hello}, ${user?.name?.split(" ")[0] || "there"}`} description="Here's what's happening on your website this week." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Visitors, last 7 days" value={a ? fmtNum(a.visitors) : "—"} icon={<Users size={16} />} trend={trend} sub={a ? <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />{a.live} on the site now</span> : " "} />
        <Stat label="Page views, last 7 days" value={a ? fmtNum(a.pageviews) : "—"} icon={<Eye size={16} />} sub={<Link to="/admin/analytics" className="text-ink underline-offset-4 hover:underline">Open analytics</Link>} />
        <Stat label="Bookings to confirm" value={d ? d.counts.pendingBookings : "—"} icon={<CalendarCheck size={16} />} sub={d ? `${d.counts.upcomingBookings} upcoming` : " "} />
        <Stat label="Unread messages" value={d ? d.counts.newMessages : "—"} icon={<Inbox size={16} />} sub={d ? `${fmtNum(d.counts.subscribers)} newsletter subscribers` : " "} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_340px]">
        <Panel title="Traffic this week" action={<Link to="/admin/analytics" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">Details<ArrowUpRight size={14} /></Link>}>
          {a ? <AreaChart data={a.series} height={210} /> : <div className="h-[210px] animate-pulse rounded-2xl bg-sunken/60" />}
        </Panel>

        {/* Search readiness: how much published content has a description written for Google */}
        <Card className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="font-heading text-[17px] tracking-[-.02em]">Search readiness</h2><p className="mt-0.5 text-[13px] text-muted">Published content with a search description</p></div>
            <Ring value={ready} />
          </div>
          <ul className="mt-4 flex-1 space-y-1">
            {seo?.gaps.slice(0, 5).map((g) => (
              <li key={g.kind + g.id}><Link to={g.to} className="group flex items-center gap-2 rounded-full px-2 py-1.5 text-[13px] hover:bg-ink/[.05]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" /><span className="truncate">{g.title}</span><span className="ml-auto shrink-0 text-muted">{g.kind}</span>
              </Link></li>
            ))}
            {seo && !seo.gaps.length && <li className="flex items-center gap-2 py-2 text-[13px] text-accent"><Check size={15} />Every published page has a description.</li>}
          </ul>
          {seo && seo.gaps.length > 5 && <p className="mt-2 text-[12px] text-muted">and {seo.gaps.length - 5} more</p>}
        </Card>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title="Upcoming bookings" className="lg:col-span-1" bodyClassName="px-2 pb-2" action={<Link to="/admin/bookings" className="text-[13px] text-muted hover:text-ink">View all</Link>}>
          <ul>
            {(d?.upcoming || []).map((b) => (
              <li key={b._id}><Link to={`/admin/bookings?open=${b._id}`} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-ink/[.04]">
                <span className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-sunken/70 py-1 leading-tight"><span className="text-[10.5px] text-accent">{fmtDay(b.date, { month: "short" })}</span><span className="font-heading text-lg">{fmtDay(b.date, { day: "numeric" })}</span></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{b.name}</span><span className="block truncate text-xs text-muted">{b.typeLabel}, {fmtTime(b.time)}</span></span>
                <Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge>
              </Link></li>
            ))}
            {d && !d.upcoming.length && <li className="px-3 py-10 text-center text-sm text-muted">No upcoming bookings.</li>}
          </ul>
        </Panel>
        <Panel title="Latest messages" className="lg:col-span-1" bodyClassName="px-2 pb-2" action={<Link to="/admin/messages" className="text-[13px] text-muted hover:text-ink">Open inbox</Link>}>
          <ul>
            {(d?.messages || []).map((m) => (
              <li key={m._id}><Link to={`/admin/messages?open=${m._id}`} className="flex items-start gap-3 rounded-2xl px-3 py-2.5 hover:bg-ink/[.04]">
                <span className={cx("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", m.status === "new" ? "bg-accent text-white" : "bg-sunken text-muted")}>{m.name.slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate text-[14px] font-medium">{m.name}</span><span className="ml-auto shrink-0 text-[11.5px] text-muted">{timeAgo(m.createdAt)}</span></span><span className="block truncate text-xs text-muted">{m.subject || m.message}</span></span>
              </Link></li>
            ))}
            {d && !d.messages.length && <li className="px-3 py-10 text-center text-sm text-muted">No messages yet.</li>}
          </ul>
        </Panel>
        <Panel title="Top countries" className="lg:col-span-1">
          <BarList items={(a?.countries || []).slice(0, 6).map((c) => ({ key: c.code || c.name, label: <>{flag(c.code)} <span className="ml-1">{c.name || "Unknown"}</span></>, value: c.visitors }))} />
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr]">
        <Panel title="Start something">
          <div className="grid grid-cols-2 gap-2">{quick.map((q) => (
            <Link key={q.to} to={q.to} className="group flex items-center gap-3 rounded-2xl bg-sunken/50 p-3 text-[13.5px] transition hover:bg-ink hover:text-paper">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink transition group-hover:bg-paper/15 group-hover:text-paper"><q.icon size={15} /></span>{q.label}
            </Link>
          ))}</div>
        </Panel>
        <Panel title="Your content">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {(d ? ([["Pages", d.counts.pages, "/admin/pages"], ["Posts", d.counts.posts, "/admin/posts"], ["Projects", d.counts.projects, "/admin/projects"], ["Services", d.counts.services, "/admin/services"], ["Subscribers", d.counts.subscribers, "/admin/subscribers"]] as const) : []).map(([l, n, to]) => (
              <Link key={l} to={to} className="rounded-2xl bg-sunken/50 px-3 py-3 transition hover:bg-sunken"><p className="font-heading text-[26px] leading-none tracking-[-.04em] tabular-nums">{n}</p><p className="mt-1.5 text-[12px] text-muted">{l}</p></Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Ring({ value }: { value: number | null }) {
  const r = 22, c = 2 * Math.PI * r, v = value ?? 0;
  return (
    <div className="relative h-14 w-14 shrink-0" role="img" aria-label={value == null ? "Checking" : `${value}% ready`}>
      <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90"><circle cx="28" cy="28" r={r} fill="none" stroke="rgb(var(--ink) / .08)" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={v >= 80 ? "rgb(var(--accent))" : "rgb(var(--dl-sun))"} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .8s var(--ease)" }} /></svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-[14px] tabular-nums">{value == null ? "…" : `${value}%`}</span>
    </div>
  );
}
