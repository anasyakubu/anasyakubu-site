import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../lib/api";
import { cx } from "../../lib/utils";
import { useMode } from "../../lib/mode";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";
import { Arrow, Section, SectionHead, Skeleton, prefersReducedMotion, type SectionData } from "../site/ui";

interface Day { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }
interface Repo { name: string; description: string | null; html_url: string; language: string | null; stargazers_count: number; forks_count: number; pushed_at: string; fork: boolean; homepage?: string | null }
interface GitHubData { profile: { login: string; name: string | null; avatar_url: string; bio: string | null; followers: number; following: number; public_repos: number; html_url: string } | null; total: number; days: Day[]; repos: Repo[] }

const LANG: Record<string, string> = { TypeScript: "#3178C6", JavaScript: "#E8C93A", Python: "#3572A5", PHP: "#4F5D95", HTML: "#E34C26", CSS: "#563D7C", Go: "#00ADD8", Java: "#B07219" };
const ago = (d: string) => { const days = Math.floor((Date.now() - Date.parse(d)) / 864e5); return days < 1 ? "today" : days < 30 ? `${days}d ago` : days < 365 ? `${Math.floor(days / 30)}mo ago` : `${Math.floor(days / 365)}y ago`; };

/** Loads GitHub data through the API (cached server-side), falling back to GitHub directly. */
async function load(user: string, n: number): Promise<GitHubData> {
  try { return (await api.get<GitHubData>(`/github/${encodeURIComponent(user)}`, { params: { repos: n } })).data; }
  catch {
    const [p, c, r] = await Promise.all([
      fetch(`https://api.github.com/users/${user}`).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=30`).then((x) => (x.ok ? x.json() : [])).catch(() => []),
    ]);
    const days: Day[] = c?.contributions || [];
    return { profile: p, total: days.reduce((a, d) => a + d.count, 0), days, repos: (Array.isArray(r) ? r : []).filter((x: Repo) => !x.fork).slice(0, n) };
  }
}

/** The year of contributions as a city of columns: one per day, height = commits. Drag to turn it. */
function Skyline({ weeks, dark, accent }: { weeks: Day[][]; dark: boolean; accent: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<Day | null>(null);
  useEffect(() => {
    const cv = canvas.current; if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const max = Math.max(1, ...weeks.flat().map((d) => d.count));
    const reduced = prefersReducedMotion();
    let angle = -0.62, target = angle, grow = reduced ? 1 : 0, raf = 0, drag: number | null = null, visible = false;
    const [ar, ag, ab] = accent.split(" ").map(Number);
    let hits: { x: number; y: number; d: Day }[] = [];
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const cols = weeks.length, s = Math.min(W / (cols * 0.95), 15), ca = Math.cos(angle), sa = Math.sin(angle);
      const cx0 = (cols - 1) / 2, cy0 = 3;
      const cells: { px: number; py: number; depth: number; h: number; d: Day }[] = [];
      weeks.forEach((w, x) => w.forEach((d, y) => {
        const gx = (x - cx0) * s, gy = (y - cy0) * s, rx = gx * ca - gy * sa, ry = gx * sa + gy * ca;
        cells.push({ px: W / 2 + rx, py: H * 0.62 + ry * 0.5, depth: ry, h: (d.count / max) * s * 7 * grow + 1.5, d });
      }));
      cells.sort((a, b) => a.depth - b.depth);
      hits = [];
      const half = s * 0.42;
      for (const c of cells) {
        const lvl = c.d.level, base = dark ? 40 : 222;
        const mixc = (k: number) => lvl === 0 ? `rgb(${base * k},${base * k},${base * k})` : `rgb(${Math.round(ar * k + (1 - lvl / 4) * 90)},${Math.round(ag * k + (1 - lvl / 4) * 90)},${Math.round(ab * k + (1 - lvl / 4) * 90)})`;
        // Diamond footprint of a square rotated into the iso plane
        const corners = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => [c.px + (a * ca - b * sa), c.py + (a * sa + b * ca) * 0.5]);
        const top = corners.map(([x, y]) => [x, y - c.h]);
        // two visible side faces: those whose bottom edge is lowest on screen
        const faces: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]];
        faces.map(([i, j]) => ({ i, j, y: (corners[i][1] + corners[j][1]) / 2 })).sort((a, b) => a.y - b.y).slice(2).forEach(({ i, j }, k) => {
          ctx.beginPath(); ctx.moveTo(corners[i][0], corners[i][1]); ctx.lineTo(corners[j][0], corners[j][1]); ctx.lineTo(top[j][0], top[j][1]); ctx.lineTo(top[i][0], top[i][1]); ctx.closePath();
          ctx.fillStyle = mixc(k ? 0.72 : 0.84); ctx.fill();
        });
        ctx.beginPath(); top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = mixc(1); ctx.fill();
        hits.push({ x: c.px, y: c.py - c.h, d: c.d });
      }
    };
    const loop = () => {
      angle += (target - angle) * 0.08; if (!drag && !reduced) target += 0.0009;
      if (grow < 1) grow = Math.min(1, grow + 0.02);
      draw(); raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { threshold: 0.15 });
    io.observe(cv);
    const down = (e: PointerEvent) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (drag !== null) { target += (e.clientX - drag) * 0.008; drag = e.clientX; return; }
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best: Day | null = null, bd = 90;
      for (const h of hits) { const dd = (h.x - mx) ** 2 + (h.y - my) ** 2; if (dd < bd) { bd = dd; best = h.d; } }
      setHover(best);
    };
    const up = () => { drag = null; };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointerleave", () => setHover(null));
    draw();
    return () => { cancelAnimationFrame(raf); io.disconnect(); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); };
  }, [weeks, dark, accent]);
  return (
    <div className="relative">
      <canvas ref={canvas} className="h-[280px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[380px]" aria-label="Contribution activity for the last twelve months, drawn in 3D" role="img" />
      <p className="pointer-events-none absolute left-5 top-5 text-[13px] text-muted">{hover ? <><span className="font-medium text-ink">{hover.count} contribution{hover.count === 1 ? "" : "s"}</span> on {new Date(hover.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</> : "Drag to turn the year around"}</p>
    </div>
  );
}

export function GitHub({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const { resolved } = useMode();
  const user = (data.username || theme.profile?.github || "").trim();
  const n = Math.min(12, Math.max(0, Number(data.repoCount) || 6));
  const [gh, setGh] = useState<GitHubData | null>(null);
  const [failed, setFailed] = useState(false);
  const [accent, setAccent] = useState("15 91 49");
  useEffect(() => { if (!user) return; let alive = true; load(user, n).then((d) => alive && setGh(d)).catch(() => alive && setFailed(true)); return () => { alive = false; }; }, [user, n]);
  useEffect(() => { const v = getComputedStyle(document.documentElement).getPropertyValue("--dl-primary").trim(); if (v) setAccent(resolved === "dark" ? v.split(" ").map((x) => String(Math.min(255, Number(x) + 60))).join(" ") : v); }, [resolved, theme]);
  const weeks = useMemo(() => { const w: Day[][] = []; const days = gh?.days || []; for (let i = 0; i < days.length; i += 7) w.push(days.slice(i, i + 7)); return w; }, [gh]);
  const streak = useMemo(() => { let best = 0, cur = 0; for (const d of gh?.days || []) { cur = d.count ? cur + 1 : 0; best = Math.max(best, cur); } return best; }, [gh]);
  if (!user) return null;
  const p = gh?.profile;
  const stats: [string, string | number][] = [["Contributions in 12 months", gh ? gh.total.toLocaleString() : "—"], ["Longest streak", gh ? `${streak} days` : "—"], ["Public repositories", p?.public_repos ?? "—"], ["Followers", p?.followers ?? "—"]];
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro}
          action={<a href={`https://github.com/${user}`} target="_blank" rel="noreferrer" className="dl-btn-secondary shrink-0"><Icon name="github" size={17} />@{user}</a>} />
        {failed ? <p className="text-muted">GitHub didn't respond. <a className="dl-link" href={`https://github.com/${user}`}>See the profile on GitHub</a>.</p> : (
          <div className="space-y-4">
            <div className="dl-reveal dl-card overflow-hidden">
              {data.showCalendar !== false && (!gh ? <Skeleton className="m-4 h-72" /> : weeks.length > 0 && <Skyline weeks={weeks} dark={resolved === "dark"} accent={accent} />)}
              <dl className="grid grid-cols-2 border-t border-ink/[.07] lg:grid-cols-4">
                {stats.map(([l, v], i) => <div key={l} className={cx("p-6", i % 2 === 1 && "border-l border-ink/[.07]", i >= 2 && "border-t border-ink/[.07] lg:border-t-0", i === 2 && "lg:border-l")}><dd className="font-heading text-[2rem] font-medium tracking-[-0.04em]">{v}</dd><dt className="mt-1 text-[13px] text-muted">{l}</dt></div>)}
              </dl>
            </div>
            {data.showRepos !== false && n > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {!gh ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44" />) : gh.repos.slice(0, n).map((r, i) => (
                  <a key={r.name} href={r.html_url} target="_blank" rel="noreferrer" className="dl-reveal dl-card-hard group flex flex-col p-6" style={{ ["--d" as string]: `${(i % 3) * 80}ms` }}>
                    <div className="flex items-center justify-between gap-3"><span className="flex min-w-0 items-center gap-2 font-mono text-[13.5px] font-medium"><Icon name="book-marked" size={15} className="shrink-0 text-muted" /><span className="truncate">{r.name}</span></span><Arrow className="text-muted transition duration-500 group-hover:rotate-45 group-hover:text-ink" /></div>
                    <p className="mt-3 line-clamp-2 flex-1 text-[14px] leading-relaxed text-muted">{r.description || "No description yet."}</p>
                    <div className="mt-5 flex items-center gap-4 text-[12.5px] text-muted">
                      {r.language && <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: LANG[r.language] || "rgb(var(--muted))" }} />{r.language}</span>}
                      <span className="flex items-center gap-1"><Icon name="star" size={12} />{r.stargazers_count}</span><span className="ml-auto">{ago(r.pushed_at)}</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}
