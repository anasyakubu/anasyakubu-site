import type { Request, Response, NextFunction } from "express";

/**
 * GitHub activity for the portfolio: profile, the last year of contributions and recent repos.
 * Fetched server-side and cached in memory for an hour, so visitors don't hit GitHub's
 * unauthenticated rate limit (60 requests/hour per IP). Set GITHUB_TOKEN to raise the limit.
 */
const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 60 * 60 * 1000;

async function getJson(url: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "anasyakubu-portfolio" };
  if (process.env.GITHUB_TOKEN && url.startsWith("https://api.github.com")) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

export async function githubActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const user = String(req.params.user || "").trim();
    if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user)) return res.status(400).json({ error: "Invalid GitHub username" });
    const n = Math.min(12, Math.max(0, Number(req.query.repos) || 6));
    const key = `${user.toLowerCase()}:${n}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) { res.set("Cache-Control", "public, max-age=900"); return res.json(hit.data); }
    const [profile, contrib, repos] = await Promise.all([
      getJson(`https://api.github.com/users/${user}`).catch(() => null),
      getJson(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`).catch(() => null),
      getJson(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=40`).catch(() => []),
    ]);
    if (!profile && !contrib) return res.status(502).json({ error: "GitHub is unavailable right now" });
    const days = Array.isArray((contrib as any)?.contributions) ? (contrib as any).contributions : [];
    const data = {
      profile: profile && { login: (profile as any).login, name: (profile as any).name, avatar_url: (profile as any).avatar_url, bio: (profile as any).bio, followers: (profile as any).followers, following: (profile as any).following, public_repos: (profile as any).public_repos, html_url: (profile as any).html_url },
      total: days.reduce((a: number, d: any) => a + (Number(d.count) || 0), 0),
      days: days.map((d: any) => ({ date: d.date, count: d.count, level: d.level })),
      repos: (Array.isArray(repos) ? repos : []).filter((r: any) => !r.fork && !r.archived).slice(0, n)
        .map((r: any) => ({ name: r.name, description: r.description, html_url: r.html_url, homepage: r.homepage, language: r.language, stargazers_count: r.stargazers_count, forks_count: r.forks_count, pushed_at: r.pushed_at, fork: false })),
    };
    cache.set(key, { at: Date.now(), data });
    res.set("Cache-Control", "public, max-age=900");
    res.json(data);
  } catch (e) { next(e); }
}
