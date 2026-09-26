import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fmtDate, readingMinutes, useList, usePosts } from "../../content/collections";
import type { Post, Project, Service } from "../../lib/types";
import { cx, pad2 } from "../../lib/utils";
import { Icon } from "../ui/Icon";
import { Arrow, Buttons, Img, Section, SectionHead, Skeleton, StatusPill, type SectionData } from "../site/ui";

const take = <T,>(arr: T[] | null, featuredOnly: boolean, limit: number, isFeatured: (x: T) => boolean) => {
  if (!arr) return null;
  const list = featuredOnly ? arr.filter(isFeatured) : arr;
  return Number(limit) > 0 ? list.slice(0, Number(limit)) : list;
};
const More = ({ data, center }: { data: SectionData; center?: boolean }) =>
  data.buttonLabel ? <div className={cx("mt-14 flex", center && "justify-center")}><Buttons primary={[data.buttonLabel, data.buttonHref]} /></div> : null;
const Loading = ({ n = 3, cls }: { n?: number; cls: string }) => <div className={cls}>{Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-72" />)}</div>;
const TINT = ["bg-sun", "bg-rose", "bg-primary text-[#FFFCF6]", "bg-[#FFFCF6] text-[#111010]"];

/* ------------------------------------------------------------ services --- */
export function ServiceCard({ s, i = 0 }: { s: Service; i?: number }) {
  return (
    <Link to={`/services/${s.slug}`} style={{ ["--d" as string]: `${i * 60}ms` }} className="dl-reveal dl-card-hard group flex flex-col p-6">
      <div className="flex items-start justify-between">
        <span className={cx("flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink text-[#111010] transition-transform duration-300 group-hover:rotate-[-10deg]", TINT[i % 4])}><Icon name={s.icon} size={22} strokeWidth={2} /></span>
        <span className="font-mono text-xs text-muted">{pad2(i + 1)}</span>
      </div>
      <h3 className="mt-6 text-[1.35rem] leading-tight">{s.title}</h3>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted">{s.summary}</p>
      {s.features?.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{s.features.slice(0, 4).map((f) => <span key={f} className="dl-chip">{f}</span>)}</div>}
      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">Learn more<Arrow /></span>
    </Link>
  );
}

export function Services({ data }: { data: SectionData }) {
  const all = useList("services");
  const list = take(all, !!data.featuredOnly, data.limit, (s) => !!s.featured);
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        {!list ? <Loading cls="grid gap-6 md:grid-cols-2 lg:grid-cols-3" /> : data.layout === "list" ? (
          <div className="divide-y-2 divide-ink/10 border-y-2 border-ink">
            {list.map((s, i) => (
              <Link key={s.slug} to={`/services/${s.slug}`} className="dl-reveal group grid items-center gap-4 py-7 sm:grid-cols-[80px_minmax(0,1fr)_minmax(0,1.3fr)_40px]">
                <span className="font-mono text-sm text-muted">{pad2(i + 1)}</span>
                <h3 className="text-2xl transition group-hover:translate-x-1">{s.title}</h3>
                <p className="text-[15px] text-muted">{s.summary}</p>
                <span className="hidden h-10 w-10 items-center justify-center rounded-full border-2 border-ink transition group-hover:bg-sun sm:flex"><Arrow /></span>
              </Link>
            ))}
          </div>
        ) : <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{list.map((s, i) => <ServiceCard key={s.slug} s={s} i={i} />)}</div>}
        <More data={data} />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ projects --- */
const Links = ({ p }: { p: Project }) => (
  <div className="flex flex-wrap gap-2">
    {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="dl-chip hover:bg-sun hover:text-[#111010]"><Icon name="globe" size={12} />Live</a>}
    {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="dl-chip hover:bg-sun hover:text-[#111010]"><Icon name="github" size={12} />Code</a>}
  </div>
);

export function ProjectCard({ p, i = 0 }: { p: Project; i?: number }) {
  return (
    <Link to={`/work/${p.slug}`} style={{ ["--d" as string]: `${(i % 3) * 70}ms` }} className="dl-reveal dl-card-hard group flex flex-col overflow-hidden">
      <div className="relative overflow-hidden border-b-2 border-ink"><Img src={p.coverImage} alt={p.title} className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
        {p.status && <StatusPill status={p.status} className="absolute left-3 top-3" />}</div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{[p.industry, p.year].filter(Boolean).join(" · ")}</p>
        <h3 className="mt-2 text-[1.4rem] leading-tight">{p.title}</h3>
        <p className="mt-2 line-clamp-2 flex-1 text-[15px] text-muted">{p.summary}</p>
        {p.stack?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{p.stack.slice(0, 4).map((t) => <span key={t} className="dl-chip">{t}</span>)}</div>}
      </div>
    </Link>
  );
}

function ShowcaseRow({ p, i }: { p: Project; i: number }) {
  const flip = i % 2 === 1;
  return (
    <Link to={`/work/${p.slug}`} className="dl-reveal group grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
      <div className={cx("relative", flip && "lg:order-2")}>
        <div className="overflow-hidden rounded-[calc(var(--dl-radius)*1.4)] border-2 border-ink shadow-hard-lg transition duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1">
          <Img src={p.coverImage} alt={p.title} className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
        </div>
        <span className="absolute -top-5 left-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-sun font-mono text-sm font-semibold text-[#111010] shadow-hard-sm">{pad2(i + 1)}</span>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">{p.status && <StatusPill status={p.status} />}{p.industry && <span className="dl-chip">{p.industry}</span>}{p.year && <span className="font-mono text-xs text-muted">{p.year}</span>}</div>
        <h3 className="mt-5 text-[2.1rem] leading-[1.02] sm:text-5xl">{p.title}</h3>
        <p className="mt-4 text-[1.05rem] leading-relaxed text-muted">{p.summary}</p>
        {p.metrics?.length > 0 && <div className="mt-6 flex flex-wrap gap-6">{p.metrics.slice(0, 3).map((m) => <div key={m.label}><p className="font-heading text-2xl font-extrabold">{m.value}</p><p className="font-mono text-[10px] uppercase tracking-wider text-muted">{m.label}</p></div>)}</div>}
        {p.stack?.length > 0 && <div className="mt-6 flex flex-wrap gap-1.5">{p.stack.slice(0, 7).map((t) => <span key={t} className="dl-chip">{t}</span>)}</div>}
        <div className="mt-7 flex flex-wrap items-center gap-4"><span className="dl-btn-primary group/btn">Read the case study<Arrow /></span><Links p={p} /></div>
      </div>
    </Link>
  );
}

export function Projects({ data }: { data: SectionData }) {
  const all = useList("projects");
  const [cat, setCat] = useState("All");
  const base = take(all, !!data.featuredOnly, 0, (p) => !!p.featured);
  const cats = useMemo(() => ["All", ...new Set((base || []).map((p) => p.industry).filter(Boolean))], [base]);
  const filtered = (base || []).filter((p) => cat === "All" || p.industry === cat);
  const list = base ? (Number(data.limit) > 0 ? filtered.slice(0, Number(data.limit)) : filtered) : null;
  const layout = data.layout || "showcase";
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        {data.showFilters && cats.length > 2 && (
          <div className="dl-reveal -mt-4 mb-12 flex flex-wrap gap-2">
            {cats.map((c) => <button key={c} type="button" onClick={() => setCat(c)} className={cx("rounded-full border-2 border-ink px-4 py-1.5 text-sm font-semibold transition", cat === c ? "bg-ink text-paper" : "bg-surface text-ink hover:bg-sun hover:text-[#111010]")}>{c}</button>)}
          </div>
        )}
        {!list ? <Loading cls="grid gap-6 md:grid-cols-2 lg:grid-cols-3" /> : list.length === 0 ? <p className="text-muted">Nothing here yet.</p>
          : layout === "grid" ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{list.map((p, i) => <ProjectCard key={p.slug} p={p} i={i} />)}</div>
          : layout === "index" ? (
            <div className="border-t-2 border-ink">
              {list.map((p, i) => (
                <Link key={p.slug} to={`/work/${p.slug}`} className="dl-reveal group grid items-center gap-3 border-b-2 border-ink/15 py-5 transition hover:bg-sun/25 sm:grid-cols-[60px_minmax(0,1.4fr)_minmax(0,1fr)_120px_32px] sm:px-2">
                  <span className="font-mono text-xs text-muted">{pad2(i + 1)}</span>
                  <span className="font-heading text-xl font-bold transition group-hover:translate-x-1 sm:text-2xl">{p.title}</span>
                  <span className="text-sm text-muted">{p.industry}</span>
                  <span className="font-mono text-xs text-muted">{p.year}</span>
                  <Arrow className="hidden sm:block" />
                </Link>
              ))}
            </div>
          ) : <div className="space-y-20 lg:space-y-28">{list.map((p, i) => <ShowcaseRow key={p.slug} p={p} i={i} />)}</div>}
        <More data={data} />
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- posts --- */
export function PostCard({ p, i = 0, large }: { p: Post; i?: number; large?: boolean }) {
  return (
    <Link to={`/writing/${p.slug}`} style={{ ["--d" as string]: `${(i % 3) * 70}ms` }} className={cx("dl-reveal dl-card-hard group flex flex-col overflow-hidden", large && "md:col-span-2")}>
      <div className="overflow-hidden border-b-2 border-ink"><Img src={p.coverImage} alt="" className={cx("w-full object-cover transition duration-700 group-hover:scale-[1.04]", large ? "aspect-[16/8]" : "aspect-[16/10]")} /></div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
          <span className={cx("dl-sticker !px-2 !py-0.5 !text-[10px]", p.type === "article" ? "bg-rose" : "bg-sun")}>{p.type === "article" ? "Article" : "Blog"}</span>
          {p.category && <span>{p.category}</span>}<span>·</span><span>{fmtDate(p.publishedAt)}</span><span>·</span><span>{p.readingMinutes || readingMinutes(p.body)} min</span>
        </div>
        <h3 className={cx("mt-3 leading-tight", large ? "text-3xl" : "text-[1.3rem]")}>{p.title}</h3>
        <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted">{p.excerpt}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold">Read<Arrow /></span>
      </div>
    </Link>
  );
}

function PostsIndex({ data }: { data: SectionData }) {
  const [type, setType] = useState(data.type || "all");
  const [category, setCategory] = useState(data.category || "");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = window.setTimeout(() => { setSearch(q); setPage(1); }, 300); return () => window.clearTimeout(t); }, [q]);
  const res = usePosts({ type, category, q: search, page, limit: Number(data.limit) || 9 });
  const tabs: [string, string][] = [["all", "All"], ["blog", "Blog"], ["article", "Articles"]];
  return (
    <>
      <div className="mb-12 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map(([k, l]) => <button key={k} type="button" onClick={() => { setType(k); setPage(1); }} className={cx("rounded-full border-2 border-ink px-4 py-1.5 text-sm font-semibold transition", type === k ? "bg-ink text-paper" : "bg-surface hover:bg-sun hover:text-[#111010]")}>{l}</button>)}
          {(res?.categories || []).length > 0 && (
            <select aria-label="Topic" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="dl-input !w-auto !rounded-full !py-1.5 text-sm">
              <option value="">All topics</option>{res!.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
        </div>
        <label className="relative block lg:w-80"><span className="sr-only">Search writing</span><Icon name="search" size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts…" className="dl-input !rounded-full !pl-10" /></label>
      </div>
      {!res ? <Loading cls="grid gap-6 md:grid-cols-2 lg:grid-cols-3" /> : res.items.length === 0 ? (
        <div className="rounded-[var(--dl-radius)] border-2 border-dashed border-ink/30 p-14 text-center text-muted">No posts match — try another search or topic.</div>
      ) : <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{res.items.map((p, i) => <PostCard key={p.slug} p={p} i={i} large={i === 0 && page === 1 && !search && type === "all" && !category && res.items.length >= 4} />)}</div>}
      {res && res.pages > 1 && (
        <div className="mt-14 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="dl-btn-secondary !px-3.5" aria-label="Previous page"><Icon name="chevron-left" size={16} /></button>
          <span className="font-mono text-sm text-muted">Page {res.page} / {res.pages}</span>
          <button type="button" disabled={page >= res.pages} onClick={() => setPage(page + 1)} className="dl-btn-secondary !px-3.5" aria-label="Next page"><Icon name="chevron-right" size={16} /></button>
        </div>
      )}
    </>
  );
}

function LatestPosts({ data }: { data: SectionData }) {
  const res = usePosts({ type: data.type, category: data.category, limit: Number(data.limit) || 3 });
  if (res && res.items.length === 0) return <p className="text-muted">New posts are on the way.</p>;
  return !res ? <Loading cls="grid gap-6 md:grid-cols-3" /> : <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{res.items.map((p, i) => <PostCard key={p.slug} p={p} i={i} />)}</div>;
}

export function Posts({ data }: { data: SectionData }) {
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        {data.mode === "index" ? <PostsIndex data={data} /> : <LatestPosts data={data} />}
        <More data={data} />
      </div>
    </Section>
  );
}
