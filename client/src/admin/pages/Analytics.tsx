import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock, Download, Eye, MousePointerClick, RefreshCw, Users, Radio, Monitor, Smartphone, Tablet } from "lucide-react";
import { api, errMsg } from "../../lib/api";
import type { Visit } from "../../lib/types";
import { cx } from "../../lib/utils";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Select, Stat, TextInput } from "../components/fields";
import { AreaChart, BarList, ShareBar, downloadCsv, flag, fmtDuration, fmtNum, timeAgo } from "../components/charts";

export interface AnalyticsData {
  totals: { pageviews: number; visitors: number; sessions: number; avgDuration: number; bounceRate: number; newVisitors: number };
  previous: { pageviews: number; visitors: number };
  series: { label: string; pageviews: number; visitors: number }[];
  pages: { path: string; views: number; visitors: number }[];
  countries: { code: string; name: string; visitors: number }[];
  regions: { country: string; region: string; visitors: number }[];
  cities: { country: string; region: string; city: string; visitors: number }[];
  referrers: { host: string; visitors: number }[];
  devices: { name: string; visitors: number }[];
  browsers: { name: string; visitors: number }[];
  os: { name: string; visitors: number }[];
  live: { count: number; visitors: { path: string; country: string; city: string; device: string; at: string }[] };
}

const RANGES: [string, string][] = [["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["90d", "Last 90 days"], ["365d", "Last 12 months"]];
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);
const deviceIcon = (d: string) => d === "mobile" ? <Smartphone size={13} /> : d === "tablet" ? <Tablet size={13} /> : <Monitor size={13} />;

function Panel({ title, children, action, className }: { title: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return <Card className={cx("p-5", className)}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-heading text-[16px] tracking-[-.02em] text-ink">{title}</h2>{action}</div>{children}</Card>;
}

export default function Analytics() {
  const [range, setRange] = useState("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [geoTab, setGeoTab] = useState<"countries" | "regions" | "cities">("countries");
  const [techTab, setTechTab] = useState<"browsers" | "os">("browsers");
  const load = useCallback(() => { api.get<AnalyticsData>("/admin/analytics", { params: { range } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e))); }, [range]);
  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => { const t = window.setInterval(load, 60000); return () => window.clearInterval(t); }, [load]);

  const t = data?.totals;
  const geo = !data ? [] : geoTab === "countries"
    ? data.countries.map((c) => ({ key: c.code || c.name, label: <span>{flag(c.code)} <span className="ml-1">{c.name || "Unknown"}</span></span>, value: c.visitors }))
    : geoTab === "regions" ? data.regions.map((r) => ({ key: r.country + r.region, label: <span>{flag(r.country)} <span className="ml-1">{r.region || "Unknown"}</span></span>, value: r.visitors }))
    : data.cities.map((c) => ({ key: c.country + c.region + c.city, label: <span>{flag(c.country)} <span className="ml-1">{c.city || "Unknown"}</span><span className="ml-1.5 text-zinc-400">{c.region}</span></span>, value: c.visitors }));

  return (
    <div>
      <PageHeader eyebrow="Insights" title="Analytics" description="Who visits the website, where they come from and what they read. Admin pages and bots are not counted."
        actions={<>
          <Select value={range} onChange={(e) => setRange(e.target.value)} className="!w-auto">{RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          <Btn variant="ghost" onClick={load} title="Refresh"><RefreshCw size={15} /></Btn>
          <Btn variant="ghost" onClick={() => downloadCsv(`/admin/analytics/export.csv?range=${range}`, `visits-${range}.csv`).catch((e) => toast.error(errMsg(e)))}><Download size={15} />Export</Btn>
        </>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Visitors" value={t ? fmtNum(t.visitors) : "—"} icon={<Users size={16} />} trend={data ? pct(t!.visitors, data.previous.visitors) : null} sub={t ? `${fmtNum(t.newVisitors)} new` : " "} />
        <Stat label="Page views" value={t ? fmtNum(t.pageviews) : "—"} icon={<Eye size={16} />} trend={data ? pct(t!.pageviews, data.previous.pageviews) : null} sub={t ? `${(t.pageviews / Math.max(1, t.sessions)).toFixed(1)} per visit` : " "} />
        <Stat label="Avg. time on page" value={t ? fmtDuration(t.avgDuration) : "—"} icon={<Clock size={16} />} sub={t ? `${fmtNum(t.sessions)} visits` : " "} />
        <Stat label="Bounce rate" value={t ? `${Math.round(t.bounceRate)}%` : "—"} icon={<MousePointerClick size={16} />} sub="Visits that saw one page" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
        <Panel title="Traffic" action={<div className="flex items-center gap-4 text-xs text-zinc-500"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Visitors</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-zinc-300" />Page views</span></div>}>
          {data ? <AreaChart data={data.series} /> : <div className="h-[220px] animate-pulse rounded-lg bg-zinc-50" />}
        </Panel>
        <Panel title="Right now" action={<span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><Radio size={13} className="animate-pulse" />Live</span>}>
          <p className="text-4xl font-bold tracking-tight text-zinc-950">{data?.live.count ?? "—"}</p>
          <p className="text-xs text-zinc-500">visitors in the last 5 minutes</p>
          <ul className="mt-4 space-y-2.5">
            {(data?.live.visitors || []).slice(0, 6).map((v, i) => (
              <li key={i} className="flex items-center gap-2.5 text-[13px]"><span className="text-base leading-none">{flag(v.country)}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium text-zinc-800">{v.path}</span><span className="block text-[11px] text-zinc-400">{v.city || "Unknown city"} · {timeAgo(v.at)}</span></span><span className="text-zinc-400">{deviceIcon(v.device)}</span></li>
            ))}
            {data && !data.live.visitors.length && <li className="text-sm text-zinc-400">No one on the site right now.</li>}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Locations" action={<div className="flex rounded-lg bg-zinc-100 p-0.5">{(["countries", "regions", "cities"] as const).map((k) => <button key={k} onClick={() => setGeoTab(k)} className={cx("rounded-md px-2.5 py-1 text-xs font-semibold capitalize", geoTab === k ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500")}>{k}</button>)}</div>}>
          <BarList items={geo.slice(0, 10)} />
        </Panel>
        <Panel title="Top pages"><BarList items={(data?.pages || []).slice(0, 10).map((p) => ({ key: p.path, label: p.path, value: p.views, sub: `${fmtNum(p.visitors)} people` }))} /></Panel>
        <Panel title="Where visitors come from"><BarList items={(data?.referrers || []).slice(0, 10).map((r) => ({ key: r.host, label: r.host || "Direct / none", value: r.visitors }))} /></Panel>
        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title="Devices">{data ? <ShareBar items={data.devices} /> : null}</Panel>
          <Panel title="Technology" action={<div className="flex rounded-lg bg-zinc-100 p-0.5">{([["browsers", "Browser"], ["os", "OS"]] as const).map(([k, l]) => <button key={k} onClick={() => setTechTab(k)} className={cx("rounded-md px-2 py-1 text-xs font-semibold", techTab === k ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500")}>{l}</button>)}</div>}>
            <BarList items={(data?.[techTab] || []).slice(0, 6).map((b) => ({ key: b.name, label: b.name || "Unknown", value: b.visitors }))} />
          </Panel>
        </div>
      </div>

      <VisitsTable range={range} />
    </div>
  );
}

function VisitsTable({ range }: { range: string }) {
  const [rows, setRows] = useState<{ items: Visit[]; page: number; pages: number; total: number } | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  useEffect(() => { setPage(1); }, [range, q]);
  useEffect(() => {
    const t = window.setTimeout(() => api.get("/admin/analytics/visits", { params: { range, page, limit: 25, q } }).then((r) => setRows(r.data)).catch(() => {}), 250);
    return () => window.clearTimeout(t);
  }, [range, page, q]);
  return (
    <Card className="mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 p-5">
        <div><h2 className="font-heading text-[16px] tracking-[-.02em] text-ink">Recent visits</h2><p className="text-xs text-zinc-500">{rows ? `${fmtNum(rows.total)} page views in this period` : " "}</p></div>
        <TextInput className="!w-64" placeholder="Filter by page, country or city…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-[13px]">
          <thead className="bg-zinc-50 text-[11px] text-zinc-400"><tr>{["When", "Page", "Location", "Device", "Source", "Time", "IP"].map((h) => <th key={h} className="px-5 py-2.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-zinc-100">
            {(rows?.items || []).map((v) => (
              <tr key={v._id} className="hover:bg-zinc-50/60">
                <td className="whitespace-nowrap px-5 py-3 text-zinc-500">{timeAgo(v.createdAt)}</td>
                <td className="max-w-[220px] truncate px-5 py-3 font-medium text-zinc-800">{v.path}{v.isNewVisitor && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">NEW</span>}</td>
                <td className="whitespace-nowrap px-5 py-3 text-zinc-600">{flag(v.country)} <span className="ml-1">{[v.city, v.region, v.countryName].filter(Boolean).join(", ") || "Unknown"}</span></td>
                <td className="whitespace-nowrap px-5 py-3 text-zinc-500"><span className="inline-flex items-center gap-1.5">{deviceIcon(v.device)}{v.browser} · {v.os}</span></td>
                <td className="max-w-[160px] truncate px-5 py-3 text-zinc-500">{v.utmSource || v.referrerHost || "Direct"}</td>
                <td className="whitespace-nowrap px-5 py-3 text-zinc-500">{v.durationSec ? fmtDuration(v.durationSec) : "—"}</td>
                <td className="whitespace-nowrap px-5 py-3 font-mono text-[11px] text-zinc-400">{v.ip || "—"}</td>
              </tr>
            ))}
            {rows && !rows.items.length && <tr><td colSpan={7} className="px-5 py-10 text-center text-zinc-400">No visits yet — share your website and they'll appear here.</td></tr>}
          </tbody>
        </table>
      </div>
      {rows && rows.pages > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 text-xs text-zinc-500">
          <span>Page {rows.page} of {rows.pages}</span>
          <div className="flex gap-2"><Btn variant="ghost" className="!py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn><Btn variant="ghost" className="!py-1" disabled={page >= rows.pages} onClick={() => setPage(page + 1)}>Next</Btn></div>
        </div>
      )}
    </Card>
  );
}
