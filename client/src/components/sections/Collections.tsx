import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fmtDate, readingMinutes, useList, usePosts } from "../../content/collections";
import type { Post, Project, Service } from "../../lib/types";
import { cx } from "../../lib/utils";
import { Icon } from "../ui/Icon";
import { Arrow, Buttons, Img, Section, SectionHead, Skeleton, StatusPill, type SectionData } from "../site/ui";
import { ProjectCover } from "../site/Phone";
import { isApp } from "../../lib/projects";

const MOBILE = "Mobile apps";

const take = <T,>(arr: T[] | null, featuredOnly: boolean, limit: number, isFeatured: (x: T) => boolean) => {
  if (!arr) return null;
  const list = featuredOnly ? arr.filter(isFeatured) : arr;
  return Number(limit) > 0 ? list.slice(0, Number(limit)) : list;
};
const More = ({ data, center }: { data: SectionData; center?: boolean }) =>
  data.buttonLabel ? <div className={cx("mt-14 flex", center && "justify-center")}><Buttons primary={[data.buttonLabel, data.buttonHref]} /></div> : null;
const Loading = ({ n = 3, cls }: { n?: number; cls: string }) => <div className={cls}>{Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-80" />)}</div>;
const delay = (i: number) => ({ ["--d" as string]: `${(i % 3) * 90}ms` });

/** Segmented pill control used for filters and tabs. */
function Segmented({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-inset">
      {options.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={cx("rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-300", value === k ? "bg-ink text-paper" : "text-ink/65 hover:text-ink")}>{l}</button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ services --- */
export function ServiceCard({ s, i = 0 }: { s: Service; i?: number }) {
  return (
    <Link to={`/services/${s.slug}`} style={delay(i)} className="dl-reveal dl-card-hard group flex flex-col p-7">
      <div className="flex items-start justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-sunken text-ink transition-colors duration-500 group-hover:bg-ink group-hover:text-paper"><Icon name={s.icon} size={21} strokeWidth={1.7} /></span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition duration-500 group-hover:rotate-45 group-hover:bg-sunken group-hover:text-ink"><Arrow /></span>
      </div>
      <h3 className="dl-h3 mt-10">{s.title}</h3>
      <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-muted">{s.summary}</p>
      {s.features?.length > 0 && <p className="mt-6 border-t border-ink/[.07] pt-4 text-[13px] leading-relaxed text-ink/60">{s.features.slice(0, 5).join(", ")}</p>}
    </Link>
  );
}

/** Service row that opens to show what's included. */
function ServiceRow({ s, open, onToggle }: { s: Service; open: boolean; onToggle: () => void }) {
  return (
    <div className="dl-reveal border-b border-ink/10">
      <button type="button" onClick={onToggle} aria-expanded={open} className="group grid w-full items-center gap-4 py-7 text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_48px] sm:gap-10">
        <span className="flex items-center gap-4"><Icon name={s.icon} size={22} className="shrink-0 text-muted" /><span className="font-heading text-[1.6rem] font-medium leading-tight tracking-[-0.035em] sm:text-[2rem]">{s.title}</span></span>
        <span className="text-[15px] leading-relaxed text-muted">{s.summary}</span>
        <span className={cx("hidden h-12 w-12 items-center justify-center rounded-full transition duration-500 sm:flex", open ? "rotate-45 bg-ink text-paper" : "bg-surface shadow-inset group-hover:bg-sunken")}><Icon name="plus" size={18} /></span>
      </button>
      <div className="grid transition-[grid-template-rows] duration-500 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
        <div className="overflow-hidden">
          <div className="grid gap-6 pb-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_48px] sm:gap-10">
            <div className="hidden sm:block" />
            <div>
              {s.features?.length > 0 && <div className="flex flex-wrap gap-1.5">{s.features.map((f) => <span key={f} className="dl-chip">{f}</span>)}</div>}
              <Link to={`/services/${s.slug}`} className="group dl-btn-secondary mt-6 !min-h-[42px]">About this service<Arrow className="transition group-hover:rotate-45" /></Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Services({ data }: { data: SectionData }) {
  const all = useList("services");
  const list = take(all, !!data.featuredOnly, data.limit, (s) => !!s.featured);
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        {!list ? <Loading cls="grid gap-4 md:grid-cols-2 lg:grid-cols-3" /> : data.layout === "list" ? (
          <div className="border-t border-ink/10">{list.map((s, i) => <ServiceRow key={s.slug} s={s} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />)}</div>
        ) : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map((s, i) => <ServiceCard key={s.slug} s={s} i={i} />)}</div>}
        <More data={data} />
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------ projects --- */
export function ProjectCard({ p, i = 0 }: { p: Project; i?: number }) {
  return (
    <Link to={`/work/${p.slug}`} style={delay(i)} className="dl-reveal dl-card-hard group flex flex-col overflow-hidden">
      <div className="relative overflow-hidden">
        <ProjectCover p={p} alt={p.title} className="block aspect-[16/10] w-full object-cover object-top transition duration-[1200ms] ease-out group-hover:scale-[1.05]" />
        {(p.status || isApp(p)) && <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">{p.status && <StatusPill status={p.status} />}{isApp(p) && <span className="dl-sticker"><Icon name="smartphone" size={13} />App</span>}</div>}
        {p.industry && <span className="dl-sticker absolute right-4 top-4">{p.industry}</span>}
      </div>
      <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
        <div className="flex items-baseline justify-between gap-3"><h3 className="dl-h3">{p.title}</h3>{p.year && <span className="text-[13px] text-muted">{p.year}</span>}</div>
        <p className="mt-2 line-clamp-2 flex-1 text-[15px] leading-relaxed text-muted">{p.summary}</p>
        {p.stack?.length > 0 && <p className="mt-4 truncate text-[13px] text-ink/55">{p.stack.slice(0, 5).join(" / ")}</p>}
      </div>
    </Link>
  );
}

/** Tall panels side by side; the one you point at opens up to show the project. */
function Showcase({ list }: { list: Project[] }) {
  const [active, setActive] = useState(0);
  const go = (d: number) => setActive((a) => (a + d + list.length) % list.length);
  return (
    <>
      <div className="dl-reveal hidden h-[min(640px,78vh)] gap-2 lg:flex" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        {list.map((p, i) => {
          const on = i === active;
          return (
            <Link key={p.slug} to={`/work/${p.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} aria-label={`${p.title} — ${p.summary}`}
              className="group relative min-w-[64px] overflow-hidden rounded-card bg-sunken transition-[flex-grow] duration-[900ms] ease-out" style={{ flexGrow: on ? 9 : 1, flexBasis: 0 }}>
              <ProjectCover p={p} lifted className={cx("absolute inset-0 block h-full w-full max-w-none object-cover object-top transition duration-[900ms] ease-out", on ? "grayscale-0" : "grayscale")} />
              <div className={cx("absolute inset-0 transition-opacity duration-700", on ? "bg-gradient-to-t from-black/55 via-black/0 to-black/0" : "bg-black/25")} />
              <span className={cx("absolute bottom-6 left-1/2 origin-center -translate-x-1/2 whitespace-nowrap font-heading text-[17px] font-medium tracking-[-0.02em] text-white transition-opacity duration-500 [writing-mode:vertical-rl] rotate-180", on ? "opacity-0" : "opacity-100")}>{p.title}</span>
              <div className={cx("absolute inset-x-4 bottom-4 transition-[opacity,transform] duration-700 ease-out", on ? "translate-y-0 opacity-100 delay-300" : "pointer-events-none translate-y-6 opacity-0")}>
                <div className="dl-glass flex items-end justify-between gap-6 rounded-[calc(var(--dl-radius)*.8)] p-6">
                  <div className="min-w-0 max-w-xl">
                    <p className="text-[13px] text-muted">{[p.industry, p.year, p.role].filter(Boolean).join(", ")}</p>
                    <h3 className="mt-1.5 font-heading text-[2.1rem] font-medium leading-[1.05] tracking-[-0.04em]">{p.title}</h3>
                    <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-ink/70">{p.summary}</p>
                    {p.metrics?.length > 0 && <div className="mt-4 flex flex-wrap gap-6">{p.metrics.slice(0, 3).map((m) => <div key={m.label}><p className="font-heading text-xl font-medium tracking-[-0.03em]">{m.value}</p><p className="text-[12px] text-muted">{m.label}</p></div>)}</div>}
                  </div>
                  <span className="dl-btn-primary shrink-0 !pr-1.5">Case study<span className="dl-btn-chip"><Arrow /></span></span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-5 hidden items-center justify-between lg:flex">
        <p className="text-sm text-muted"><span className="font-mono tabular-nums text-ink">{String(active + 1).padStart(2, "0")}</span> of {String(list.length).padStart(2, "0")}</p>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous project" onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset transition hover:bg-ink hover:text-paper"><Icon name="arrow-left" size={17} /></button>
          <button type="button" aria-label="Next project" onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-inset transition hover:bg-ink hover:text-paper"><Icon name="arrow-right" size={17} /></button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:hidden">{list.map((p, i) => <ProjectCard key={p.slug} p={p} i={i} />)}</div>
    </>
  );
}

/** A plain index of projects; the cover follows the pointer over the row. */
function IndexList({ list }: { list: Project[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  return (
    <div ref={box} className="relative border-t border-ink/10" onMouseLeave={() => setHover(null)}
      onMouseMove={(e) => { const r = box.current!.getBoundingClientRect(); setPos({ x: e.clientX - r.left, y: e.clientY - r.top }); }}>
      {list.map((p, i) => (
        <Link key={p.slug} to={`/work/${p.slug}`} onMouseEnter={() => setHover(i)}
          className={cx("dl-reveal group grid items-center gap-2 border-b border-ink/10 py-6 transition-colors sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_100px_32px] sm:gap-6", hover !== null && hover !== i && "text-ink/35")}>
          <span className="font-heading text-[1.7rem] font-medium leading-tight tracking-[-0.035em] transition-transform duration-500 group-hover:translate-x-2 sm:text-[2.2rem]">{p.title}</span>
          <span className="text-[15px] text-muted">{p.industry}</span>
          <span className="text-[15px] text-muted">{p.year}</span>
          <Arrow size={18} className="hidden transition duration-500 group-hover:rotate-45 sm:block" />
        </Link>
      ))}
      <div aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 hidden w-[300px] overflow-hidden rounded-[18px] shadow-lift transition-[opacity,transform] duration-300 ease-out lg:block"
        style={{ transform: `translate(${pos.x + 24}px, ${pos.y - 100}px) rotate(${hover === null ? 0 : -3}deg) scale(${hover === null ? 0.85 : 1})`, opacity: hover === null ? 0 : 1 }}>
        {list.map((p, i) => <ProjectCover key={p.slug} p={p} className={cx("aspect-[4/3] w-full object-cover", i === hover ? "block" : "hidden")} />)}
      </div>
    </div>
  );
}

export function Projects({ data }: { data: SectionData }) {
  const all = useList("projects");
  const [cat, setCat] = useState("All");
  const base = take(all, !!data.featuredOnly, 0, (p) => !!p.featured);
  // "Mobile apps" appears as a filter as soon as one project is an app; the rest come from each project's category.
  const cats = useMemo(() => ["All", ...((base || []).some(isApp) ? [MOBILE] : []), ...new Set((base || []).map((p) => p.industry).filter(Boolean))], [base]);
  const filtered = (base || []).filter((p) => cat === "All" || (cat === MOBILE ? isApp(p) : p.industry === cat));
  const list = base ? (Number(data.limit) > 0 ? filtered.slice(0, Number(data.limit)) : filtered) : null;
  const layout = data.layout || "showcase";
  return (
    <Section data={data}>
      <div className="dl-container">
        <SectionHead eyebrow={data.eyebrow} title={data.title} accent={data.titleAccent} intro={data.intro} />
        {data.showFilters && cats.length > 2 && <div className="dl-reveal -mt-2 mb-10"><Segmented label="Filter projects" value={cat} onChange={setCat} options={cats.map((c) => [c, c])} /></div>}
        {!list ? <Loading cls="grid gap-4 md:grid-cols-2 lg:grid-cols-3" /> : list.length === 0 ? <p className="text-muted">No projects in this category yet.</p>
          : layout === "grid" ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map((p, i) => <ProjectCard key={p.slug} p={p} i={i} />)}</div>
          : layout === "index" ? <IndexList list={list} />
          : <Showcase key={cat} list={list} />}
        <More data={data} />
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- posts --- */
const meta = (p: Post) => `${p.readingMinutes || readingMinutes(p.body)} min read`;

export function PostCard({ p, i = 0 }: { p: Post; i?: number; large?: boolean }) {
  return (
    <Link to={`/writing/${p.slug}`} style={delay(i)} className="dl-reveal dl-card-hard group flex flex-col overflow-hidden">
      <div className="relative overflow-hidden">
        <Img src={p.coverImage} alt="" className="block aspect-[16/9] w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.05]" />
        {(p.category || p.type) && <span className="dl-sticker absolute right-4 top-4 max-w-[calc(100%-2rem)] truncate">{p.category || (p.type === "article" ? "Article" : "Blog")}</span>}
      </div>
      <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
        <h3 className="text-[1.3rem] font-medium leading-[1.2] tracking-[-0.025em]">{p.title}</h3>
        <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted">{p.excerpt}</p>
        <p className="mt-auto flex items-center gap-2 pt-5 text-[13px] text-muted"><span className="h-1.5 w-1.5 rounded-full bg-ink" />{meta(p)}<span className="ml-auto">{fmtDate(p.publishedAt)}</span></p>
      </div>
    </Link>
  );
}

/** Wide card for the newest post: picture on one side, story on the other. */
export function FeaturedPost({ p }: { p: Post }) {
  return (
    <Link to={`/writing/${p.slug}`} className="dl-reveal dl-card-hard group grid overflow-hidden lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      {/* The cover keeps its own 16:9 shape so it is never cropped; the text is clamped to fit beside it. */}
      <div className="relative aspect-[16/9] overflow-hidden bg-sunken lg:self-center"><Img src={p.coverImage} alt="" className="absolute inset-0 block h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.04]" /></div>
      <div className="flex min-w-0 flex-col p-6 sm:p-9 lg:px-9 lg:py-8">
        {p.category && <span className="dl-chip max-w-full self-start truncate">{p.category}</span>}
        <h3 className="mt-4 font-heading text-[1.9rem] font-medium leading-[1.08] tracking-[-0.04em] sm:text-[2.3rem] lg:line-clamp-4 lg:text-[clamp(1.5rem,2vw,2.1rem)]">{p.title}</h3>
        <p className="mt-3 text-[1rem] leading-relaxed text-muted lg:line-clamp-2 xl:line-clamp-3">{p.excerpt}</p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-6 text-[13px] text-muted">
          <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-ink" />{meta(p)}</span>
          <span className="font-heading text-[15px] font-medium text-ink">by {p.authorName}</span>
        </div>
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
  const first = page === 1 && !search && type === "all" && !category && (res?.items.length || 0) >= 3;
  return (
    <>
      <div className="mb-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Post type" value={type} onChange={(k) => { setType(k); setPage(1); }} options={[["all", "All"], ["blog", "Blog"], ["article", "Articles"]]} />
          {(res?.categories || []).length > 0 && (
            <select aria-label="Topic" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="dl-input !w-auto !rounded-full !bg-surface !py-2.5 shadow-inset">
              <option value="">All topics</option>{res!.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
        </div>
        <label className="relative block lg:w-80"><span className="sr-only">Search writing</span><Icon name="search" size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts" className="dl-input !rounded-full !bg-surface !pl-11 shadow-inset" /></label>
      </div>
      {!res ? <Loading cls="grid gap-4 md:grid-cols-2 lg:grid-cols-3" /> : res.items.length === 0 ? (
        <div className="rounded-card border border-dashed border-ink/15 p-14 text-center text-muted">No posts match that search. Try a broader word or another topic.</div>
      ) : (
        <div className="space-y-4">
          {first && <FeaturedPost p={res.items[0]} />}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{(first ? res.items.slice(1) : res.items).map((p, i) => <PostCard key={p.slug} p={p} i={i} />)}</div>
        </div>
      )}
      {res && res.pages > 1 && (
        <div className="mt-14 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="dl-btn-secondary !px-3.5" aria-label="Previous page"><Icon name="chevron-left" size={16} /></button>
          <span className="text-sm text-muted">Page {res.page} of {res.pages}</span>
          <button type="button" disabled={page >= res.pages} onClick={() => setPage(page + 1)} className="dl-btn-secondary !px-3.5" aria-label="Next page"><Icon name="chevron-right" size={16} /></button>
        </div>
      )}
    </>
  );
}

function LatestPosts({ data }: { data: SectionData }) {
  const res = usePosts({ type: data.type, category: data.category, limit: Number(data.limit) || 3 });
  if (res && res.items.length === 0) return <p className="text-muted">The first posts are being written.</p>;
  if (!res) return <Loading cls="grid gap-4 md:grid-cols-3" />;
  const [lead, ...rest] = res.items;
  return (
    <div className="space-y-4">
      <FeaturedPost p={lead} />
      {rest.length > 0 && <div className={cx("grid gap-4 md:grid-cols-2", rest.length > 2 && "lg:grid-cols-3")}>{rest.map((p, i) => <PostCard key={p.slug} p={p} i={i} />)}</div>}
    </div>
  );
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
