import { useState } from "react";
import { api } from "../../lib/api";
import { cx } from "../../lib/utils";

/** 🇳🇬 from "NG". */
export const flag = (code?: string) => (code && /^[A-Za-z]{2}$/.test(code) ? String.fromCodePoint(...code.toUpperCase().split("").map((c) => 127397 + c.charCodeAt(0))) : "🌐");
export const fmtNum = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n ?? 0));
export const fmtDuration = (s: number) => { s = Math.round(s || 0); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`; };
export const timeAgo = (d: string) => {
  const s = Math.max(0, (Date.now() - Date.parse(d)) / 1000);
  if (s < 60) return "just now"; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/** Downloads an authenticated CSV export. */
export async function downloadCsv(path: string, filename: string) {
  const r = await api.get(path, { responseType: "blob" });
  const url = URL.createObjectURL(r.data as Blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Smooth two-series area chart in plain SVG (no chart library needed). */
export function AreaChart({ data, height = 220 }: { data: { label: string; pageviews: number; visitors: number }[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 800, H = height, P = { t: 12, r: 8, b: 26, l: 34 };
  const max = Math.max(4, ...data.map((d) => d.pageviews));
  const nice = Math.ceil(max / 4) * 4;
  const x = (i: number) => P.l + (data.length <= 1 ? 0 : (i * (W - P.l - P.r)) / (data.length - 1));
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - v / nice);
  const path = (k: "pageviews" | "visitors") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(" ");
  const area = (k: "pageviews" | "visitors") => `${path(k)} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const every = Math.ceil(data.length / 8);
  if (!data.length) return <div className="flex h-[220px] items-center justify-center text-sm text-zinc-400">No data yet</div>;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" onMouseLeave={() => setHover(null)} role="img" aria-label="Visitors and page views over time">
        <defs>
          <linearGradient id="gv" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity=".22" /><stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0" /></linearGradient>
          <linearGradient id="gp" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgb(var(--ink))" stopOpacity=".07" /><stop offset="100%" stopColor="rgb(var(--ink))" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => { const v = (nice / 4) * i; return <g key={i}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgb(var(--ink) / .06)" /><text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="10" fill="rgb(var(--muted))">{fmtNum(v)}</text></g>; })}
        <path d={area("pageviews")} fill="url(#gp)" /><path d={path("pageviews")} fill="none" stroke="rgb(var(--ink) / .22)" strokeWidth="1.5" />
        <path d={area("visitors")} fill="url(#gv)" /><path d={path("visitors")} fill="none" stroke="rgb(var(--accent))" strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={i}>
            {i % every === 0 && <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="rgb(var(--muted))">{d.label}</text>}
            <rect x={x(i) - (W / data.length) / 2} y={0} width={W / data.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
            {hover === i && <><line x1={x(i)} x2={x(i)} y1={P.t} y2={y(0)} stroke="rgb(var(--ink) / .15)" strokeDasharray="3 3" /><circle cx={x(i)} cy={y(d.visitors)} r="4" fill="rgb(var(--surface))" stroke="rgb(var(--accent))" strokeWidth="2" /></>}
          </g>
        ))}
      </svg>
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute top-2 rounded-lg bg-surface shadow-inset px-3 py-2 text-xs shadow-lg" style={{ left: `min(calc(${(x(hover) / W) * 100}% + 10px), calc(100% - 150px))` }}>
          <p className="font-semibold text-zinc-900">{data[hover].label}</p>
          <p className="mt-1 flex items-center gap-1.5 text-zinc-600"><span className="h-2 w-2 rounded-full bg-primary" />{data[hover].visitors} visitors</p>
          <p className="flex items-center gap-1.5 text-zinc-600"><span className="h-2 w-2 rounded-full bg-zinc-300" />{data[hover].pageviews} page views</p>
        </div>
      )}
    </div>
  );
}

/** Ranked list with proportional bars. */
export function BarList({ items, empty = "No data yet", className }: { items: { key: string; label: React.ReactNode; value: number; sub?: React.ReactNode }[]; empty?: string; className?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="py-8 text-center text-sm text-zinc-400">{empty}</p>;
  return (
    <ul className={cx("space-y-1", className)}>
      {items.map((i) => (
        <li key={i.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-[13px]">
          <span className="absolute inset-y-0 left-0 rounded-md bg-primary/[.07]" style={{ width: `${(i.value / max) * 100}%` }} />
          <span className="relative min-w-0 truncate text-zinc-700">{i.label}</span>
          <span className="relative shrink-0 font-semibold tabular-nums text-zinc-900">{fmtNum(i.value)}{i.sub && <span className="ml-1.5 font-normal text-zinc-400">{i.sub}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

/** Horizontal stacked share bar (devices etc). */
export function ShareBar({ items }: { items: { name: string; visitors: number }[] }) {
  const total = items.reduce((a, b) => a + b.visitors, 0) || 1;
  const colors = ["bg-zinc-900", "bg-primary", "bg-sky-400", "bg-zinc-300", "bg-violet-400"];
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-100">{items.map((d, i) => <span key={d.name} className={colors[i % colors.length]} style={{ width: `${(d.visitors / total) * 100}%` }} />)}</div>
      <ul className="mt-3 space-y-1.5">{items.map((d, i) => <li key={d.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2 capitalize text-zinc-600"><span className={cx("h-2 w-2 rounded-full", colors[i % colors.length])} />{d.name || "Unknown"}</span><span className="tabular-nums text-zinc-500">{Math.round((d.visitors / total) * 100)}%</span></li>)}</ul>
    </div>
  );
}
