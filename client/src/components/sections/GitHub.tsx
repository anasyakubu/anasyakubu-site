import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { cx } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeContext";
import { Icon } from "../ui/Icon";
import { Section, SectionHead, Skeleton, type SectionData } from "../site/ui";

interface Day { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }
interface Repo { name: string; description: string | null; html_url: string; language: string | null; stargazers_count: number; forks_count: number; pushed_at: string; fork: boolean; homepage?: string | null }
interface GitHubData { profile: { login: string; name: string | null; avatar_url: string; bio: string | null; followers: number; following: number; public_repos: number; html_url: string } | null; total: number; days: Day[]; repos: Repo[] }

const LEVEL = ["bg-ink/[.07]", "bg-primary/35", "bg-primary/60", "bg-primary/85", "bg-primary"];
const LANG: Record<string, string> = { TypeScript: "#3178C6", JavaScript: "#F1E05A", Python: "#3572A5", PHP: "#4F5D95", HTML: "#E34C26", CSS: "#563D7C", Go: "#00ADD8", Java: "#B07219" };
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

export function GitHub({ data }: { data: SectionData }) {
  const { theme } = useTheme();
  const user = (data.username || theme.profile?.github || "").trim();
  const n = Math.min(12, Math.max(0, Number(data.repoCount) || 6));
  const [gh, setGh] = useState<GitHubData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (!user) return; let alive = true; load(user, n).then((d) => alive && setGh(d)).catch(() => alive && setFailed(true)); return () => { alive = false; }; }, [user, n]);
  const weeks = useMemo(() => { const w: Day[][] = []; const days = gh?.days || []; for (let i = 0; i < days.length; i += 7) w.push(days.slice(i, i + 7)); return w; }, [gh]);
  const streak = useMemo(() => { let best = 0, cur = 0; for (const d of gh?.days || []) { cur = d.count ? cur + 1 : 0; best = Math.max(best, cur); } return best; }, [gh]);
  if (!user) return null;
  const p = gh?.profile;
  const stats: [string, string | number][] = [["Contributions · 12 mo", gh ? gh.total.toLocaleString() : "—"], ["Longest streak", gh ? `${streak} days` : "—"], ["Public repos", p?.public_repos ?? "—"], ["Followers", p?.followers ?? "—"]];
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro}
          action={<a href={`https://github.com/${user}`} target="_blank" rel="noreferrer" className="dl-btn-secondary shrink-0"><Icon name="github" size={17} />@{user}</a>} />
        {failed ? <p className="text-muted">GitHub couldn't be reached right now — <a className="underline" href={`https://github.com/${user}`}>see the profile on GitHub</a>.</p> : (
          <div className="space-y-6">
            <dl className="dl-reveal grid grid-cols-2 gap-px overflow-hidden rounded-[var(--dl-radius)] border-2 border-ink bg-ink lg:grid-cols-4">
              {stats.map(([l, v]) => <div key={l} className="bg-surface p-5"><dd className="font-heading text-3xl font-extrabold tracking-tight">{v}</dd><dt className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted">{l}</dt></div>)}
            </dl>
            {data.showCalendar !== false && (
              <div className="dl-reveal rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-5">
                {!gh ? <Skeleton className="h-32" /> : (
                  <>
                    <div className="overflow-x-auto pb-2 scrollbar-hidden"><div className="flex w-max gap-[3px]">
                      {weeks.map((w, i) => <div key={i} className="flex flex-col gap-[3px]">{w.map((d) => <span key={d.date} title={`${d.count} contribution${d.count === 1 ? "" : "s"} on ${d.date}`} className={cx("h-[11px] w-[11px] rounded-[3px]", LEVEL[d.level])} />)}</div>)}
                    </div></div>
                    <div className="mt-3 flex items-center justify-end gap-1.5 font-mono text-[10px] text-muted">Less{LEVEL.map((l, i) => <span key={i} className={cx("h-[10px] w-[10px] rounded-[2px]", l)} />)}More</div>
                  </>
                )}
              </div>
            )}
            {data.showRepos !== false && n > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {!gh ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />) : gh.repos.slice(0, n).map((r, i) => (
                  <a key={r.name} href={r.html_url} target="_blank" rel="noreferrer" className="dl-reveal dl-card-hard group flex flex-col p-5" style={{ ["--d" as string]: `${(i % 3) * 60}ms` }}>
                    <div className="flex items-center justify-between gap-3"><span className="flex min-w-0 items-center gap-2 font-mono text-sm font-semibold"><Icon name="book-marked" size={15} className="shrink-0" /><span className="truncate">{r.name}</span></span><Icon name="arrow-up-right" size={16} className="shrink-0 transition group-hover:rotate-45" /></div>
                    <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted">{r.description || "No description yet."}</p>
                    <div className="mt-4 flex items-center gap-4 font-mono text-[11px] text-muted">
                      {r.language && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-ink/40" style={{ background: LANG[r.language] || "rgb(var(--dl-sun))" }} />{r.language}</span>}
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
