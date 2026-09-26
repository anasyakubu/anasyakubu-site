import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarCheck, Eye, Inbox, Mail, Newspaper, Plus, Users, Palette, FileText, Briefcase } from "lucide-react";
import { api } from "../../lib/api";
import type { Booking, Message } from "../../lib/types";
import { useAdminAuth } from "../components/auth";
import { PageHeader } from "../components/AdminLayout";
import { Badge, Card, Stat } from "../components/fields";
import { AreaChart, BarList, flag, fmtNum, timeAgo } from "../components/charts";
import { fmtDay, fmtTime } from "../../lib/booking";

interface Dash {
  counts: { pendingBookings: number; upcomingBookings: number; newMessages: number; subscribers: number; posts: number; projects: number; services: number; pages: number };
  analytics: { visitors: number; pageviews: number; previousVisitors: number; series: { label: string; pageviews: number; visitors: number }[]; countries: { code: string; name: string; visitors: number }[]; live: number };
  upcoming: Booking[];
  messages: Message[];
}

const STATUS_TONE = { pending: "amber", confirmed: "green", completed: "slate", cancelled: "red" } as const;

export default function Dashboard() {
  const { user } = useAdminAuth();
  const [d, setD] = useState<Dash | null>(null);
  useEffect(() => { api.get<Dash>("/admin/dashboard").then((r) => setD(r.data)).catch(() => {}); }, []);
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const a = d?.analytics;
  const trend = a && a.previousVisitors ? ((a.visitors - a.previousVisitors) / a.previousVisitors) * 100 : null;
  const quick = [
    { to: "/admin/posts/new", label: "Write a post", icon: Newspaper }, { to: "/admin/projects/new", label: "Add a project", icon: Briefcase },
    { to: "/admin/pages", label: "Edit pages", icon: FileText }, { to: "/admin/theme", label: "Design & settings", icon: Palette },
  ];
  return (
    <div>
      <PageHeader eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} title={`${hello}, ${user?.name?.split(" ")[0] || "there"}`} description="Here's what's happening on your website." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Visitors · 7 days" value={a ? fmtNum(a.visitors) : "—"} icon={<Users size={16} />} trend={trend} sub={a ? <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />{a.live} on the site now</span> : " "} />
        <Stat label="Page views · 7 days" value={a ? fmtNum(a.pageviews) : "—"} icon={<Eye size={16} />} sub={<Link to="/admin/analytics" className="font-medium text-primary">Open analytics →</Link>} />
        <Stat label="Bookings to confirm" value={d ? d.counts.pendingBookings : "—"} icon={<CalendarCheck size={16} />} sub={d ? `${d.counts.upcomingBookings} upcoming` : " "} />
        <Stat label="Unread messages" value={d ? d.counts.newMessages : "—"} icon={<Inbox size={16} />} sub={d ? `${fmtNum(d.counts.subscribers)} newsletter subscribers` : " "} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold text-zinc-900">Traffic this week</h2><Link to="/admin/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900">Details<ArrowUpRight size={13} /></Link></div>
          {a ? <AreaChart data={a.series} height={200} /> : <div className="h-[200px] animate-pulse rounded-lg bg-zinc-50" />}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-zinc-900">Top countries</h2>
          <BarList items={(a?.countries || []).slice(0, 6).map((c) => ({ key: c.code || c.name, label: <>{flag(c.code)} <span className="ml-1">{c.name || "Unknown"}</span></>, value: c.visitors }))} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4"><h2 className="text-sm font-semibold text-zinc-900">Upcoming bookings</h2><Link to="/admin/bookings" className="text-xs font-semibold text-zinc-500 hover:text-zinc-900">View all</Link></div>
          <ul className="divide-y divide-zinc-100">
            {(d?.upcoming || []).map((b) => (
              <li key={b._id}><Link to={`/admin/bookings?open=${b._id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-zinc-50/60">
                <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-zinc-200 bg-white py-1"><span className="text-[10px] font-semibold uppercase text-primary">{fmtDay(b.date, { month: "short" })}</span><span className="text-lg font-bold leading-tight text-zinc-900">{fmtDay(b.date, { day: "numeric" })}</span></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-zinc-900">{b.name}</span><span className="block truncate text-xs text-zinc-500">{b.typeLabel} · {fmtTime(b.time)} · {b.meetingMode}</span></span>
                <Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge>
              </Link></li>
            ))}
            {d && !d.upcoming.length && <li className="px-5 py-10 text-center text-sm text-zinc-400">No upcoming bookings yet.</li>}
          </ul>
        </Card>
        <Card>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4"><h2 className="text-sm font-semibold text-zinc-900">Latest messages</h2><Link to="/admin/messages" className="text-xs font-semibold text-zinc-500 hover:text-zinc-900">Open inbox</Link></div>
          <ul className="divide-y divide-zinc-100">
            {(d?.messages || []).map((m) => (
              <li key={m._id}><Link to={`/admin/messages?open=${m._id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-zinc-50/60">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-600">{m.name.slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate text-sm font-semibold text-zinc-900">{m.name}</span>{m.status === "new" && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}<span className="ml-auto shrink-0 text-[11px] text-zinc-400">{timeAgo(m.createdAt)}</span></span><span className="block truncate text-xs text-zinc-500">{m.subject} — {m.message}</span></span>
              </Link></li>
            ))}
            {d && !d.messages.length && <li className="px-5 py-10 text-center text-sm text-zinc-400">No messages yet.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">Quick actions</h2>
          <div className="grid grid-cols-2 gap-2">{quick.map((q) => <Link key={q.to} to={q.to} className="group flex items-center gap-3 rounded-xl border border-zinc-200 p-3 text-[13px] font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 transition group-hover:bg-zinc-950 group-hover:text-white"><q.icon size={15} /></span>{q.label}</Link>)}</div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">Your content</h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            {d && ([["Pages", d.counts.pages, "/admin/pages"], ["Posts", d.counts.posts, "/admin/posts"], ["Projects", d.counts.projects, "/admin/projects"], ["Services", d.counts.services, "/admin/services"], ["Subscribers", d.counts.subscribers, "/admin/subscribers"]] as const).map(([l, n, to]) => (
              <Link key={l} to={to} className="rounded-xl border border-zinc-100 bg-zinc-50/60 p-3 transition hover:border-zinc-300"><p className="text-xl font-bold text-zinc-950">{n}</p><p className="text-[11px] text-zinc-500">{l}</p></Link>
            ))}
          </div>
          <Link to="/admin/posts/new" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary"><Plus size={13} />New post</Link>
          <span className="mx-2 text-zinc-300">·</span>
          <Link to="/admin/subscribers" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"><Mail size={13} />Subscribers</Link>
        </Card>
      </div>
    </div>
  );
}
