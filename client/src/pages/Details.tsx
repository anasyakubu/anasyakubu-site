import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { fmtDate, readingMinutes, useEntry, useList, usePost } from "../content/collections";
import { getSectionDef } from "../content/sections";
import { Icon } from "../components/ui/Icon";
import { Arrow, Chip, Img, Rich, Skeleton, StatusPill, useReducedMotion, useScrollProgress } from "../components/site/ui";
import { useSeo } from "../seo/useSeo";
import { postMeta, projectMeta, serviceMeta } from "../seo/meta";
import { canonicalUrl } from "../seo/config";
import { PostCard, ProjectCard, ServiceCard } from "../components/sections/Collections";
import { ProjectCover, ScreensStrip, StoreButtons } from "../components/site/Phone";
import { platformLabel } from "../lib/projects";
import type { Project } from "../lib/types";
import { Cta, Newsletter } from "../components/sections/Blocks";
import { PostBody, useActiveHeading, type TocItem } from "../components/site/PostBody";
import { useTheme } from "../theme/ThemeContext";
import { assetUrl } from "../lib/api";
import { cx } from "../lib/utils";
import { useReveal } from "./reveal";
import NotFound from "./NotFound";

const CTA = { ...getSectionDef("cta")!.defaults };
function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("relative pb-14 pt-32 lg:pt-40", className)}><div className="dl-container">{children}</div></section>;
}
function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
      {items.map(([label, href], i) => <span key={i} className="flex items-center gap-1.5">{i > 0 && <Icon name="chevron-right" size={13} className="opacity-50" />}{href ? <Link to={href} className="transition hover:text-ink">{label}</Link> : <span className="text-ink">{label}</span>}</span>)}
    </nav>
  );
}
const Loading = () => <Shell><Skeleton className="h-6 w-40" /><Skeleton className="mt-6 h-24 w-3/4" /><Skeleton className="mt-8 h-96 w-full" /></Shell>;
function Related({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <section className="py-24">
      <div className="dl-container">
        <div className="mb-10 flex items-end justify-between gap-6"><h2 className="dl-h2">{title}</h2><Link to={href} className="group dl-btn-secondary hidden sm:inline-flex">See all<Arrow className="transition group-hover:rotate-45" /></Link></div>
        {children}
      </div>
    </section>
  );
}
const Block = ({ label, children }: { label: string; children: ReactNode }) => <div className="dl-reveal"><p className="dl-eyebrow">{label}</p><div className="mt-6">{children}</div></div>;

/* --------------------------------------------------------------- service --- */
export function ServiceDetail() {
  const { slug = "" } = useParams();
  const { item: s, status } = useEntry("services", slug);
  const all = useList("services");
  const { theme } = useTheme();
  useSeo(s ? serviceMeta(s, theme) : null);
  useReveal(s);
  if (status === "loading") return <Loading />;
  if (!s) return <NotFound />;
  return (
    <>
      <Shell>
        <Crumbs items={[["Home", "/"], ["Services", "/services"], [s.title]]} />
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-ink text-paper animate-pop"><Icon name={s.icon} size={24} strokeWidth={1.7} /></span>
            <h1 className="dl-h1 mt-8 animate-rise">{s.title}</h1>
            <p className="dl-lead mt-6 animate-rise [animation-delay:100ms]">{s.summary}</p>
            <div className="mt-9 flex flex-wrap gap-3 animate-rise [animation-delay:200ms]"><Link to={`/book?type=${s.bookingType || "project"}`} className="group dl-btn-primary">Book a call about this<Chip /></Link><Link to="/contact" className="dl-btn-secondary">Send a message</Link></div>
          </div>
          <aside className="dl-card p-7 animate-pop [animation-delay:150ms]">
            {s.startingPrice && <div className="border-b border-ink/[.07] pb-5"><p className="text-[13px] text-muted">Starting from</p><p className="mt-1 font-heading text-[2.2rem] font-medium tracking-[-0.04em]">{s.startingPrice}</p></div>}
            {s.duration && <div className="border-b border-ink/[.07] py-5"><p className="text-[13px] text-muted">Typical timeline</p><p className="mt-1 font-medium">{s.duration}</p></div>}
            {s.deliverables?.length > 0 && <div className={cx((s.startingPrice || s.duration) && "pt-5")}><p className="text-[13px] text-muted">What you get</p><ul className="mt-3 space-y-2.5">{s.deliverables.map((d) => <li key={d} className="flex gap-2.5 text-[15px]"><Icon name="check" size={17} strokeWidth={2.2} className="mt-0.5 shrink-0 text-accent" />{d}</li>)}</ul></div>}
          </aside>
        </div>
      </Shell>
      <section className="border-t border-ink/10 py-20">
        <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Rich html={s.body} />
          {s.features?.length > 0 && <Block label="What's included"><div className="flex flex-wrap gap-1.5">{s.features.map((f) => <span key={f} className="dl-chip !text-[13.5px]">{f}</span>)}</div></Block>}
        </div>
      </section>
      {all && all.length > 1 && <Related title="Other services" href="/services"><div className="grid gap-4 md:grid-cols-3">{all.filter((x) => x.slug !== s.slug).slice(0, 3).map((x, i) => <ServiceCard key={x.slug} s={x} i={i} />)}</div></Related>}
      <Cta data={CTA} />
    </>
  );
}

/** The cover starts tilted back like a screen on a desk and lies flat as you scroll to it. */
function TiltCover({ src, alt, project }: { src: string; alt: string; project?: Project }) {
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  const t = useReducedMotion() ? 1 : Math.min(1, p * 2.4);
  return (
    <div ref={ref} className="dl-container" style={{ perspective: "1600px" }}>
      <div className="overflow-hidden rounded-card bg-sunken shadow-lift" style={{ transform: `rotateX(${(1 - t) * 24}deg) scale(${0.9 + t * 0.1})`, transformOrigin: "50% 100%" }}>
        {project ? <ProjectCover p={project} alt={alt} eager className="aspect-[16/8.5] w-full object-cover" /> : <Img src={src} alt={alt} eager className="aspect-[16/8.5] w-full object-cover" />}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- project --- */
export function ProjectDetail() {
  const { slug = "" } = useParams();
  const { item: p, status } = useEntry("projects", slug);
  const all = useList("projects");
  const { theme } = useTheme();
  useSeo(p ? projectMeta(p, theme) : null);
  useReveal(p);
  if (status === "loading") return <Loading />;
  if (!p) return <NotFound />;
  const facts: [string, string][] = ([["Context", p.client], ["Category", p.industry], ["Platform", platformLabel(p)], ["Role", p.role], ["Year", p.year]] as [string, string][]).filter(([, v]) => v);
  const idx = (all || []).findIndex((x) => x.slug === p.slug);
  const next = all && all.length > 1 ? all[(idx + 1) % all.length] : null;
  return (
    <>
      <Shell className="!pb-12">
        <Crumbs items={[["Home", "/"], ["Work", "/work"], [p.title]]} />
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <div className="flex flex-wrap items-center gap-2 animate-rise">{p.status && <StatusPill status={p.status} />}{p.services?.map((s) => <span key={s} className="dl-chip">{s}</span>)}</div>
            <h1 className="dl-h1 mt-7 max-w-5xl animate-rise [animation-delay:80ms]">{p.title}</h1>
          </div>
          <div className="animate-rise [animation-delay:160ms]">
            <p className="text-[1.08rem] leading-relaxed text-muted">{p.summary}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <StoreButtons p={p} />
              {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" className={cx("group", p.appStoreUrl || p.playStoreUrl ? "dl-btn-secondary" : "dl-btn-primary")}>{p.platform === "mobile" ? "Visit the website" : "Visit the live site"}{!(p.appStoreUrl || p.playStoreUrl) && <Chip />}</a>}
              {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="dl-btn-secondary"><Icon name="github" size={16} />Source code</a>}
            </div>
          </div>
        </div>
      </Shell>
      <TiltCover src={p.coverImage} alt={p.title} project={p} />
      {facts.length > 0 && (
        <div className="dl-container">
          <dl className={cx("mt-10 grid grid-cols-2 gap-x-8 gap-y-6", facts.length > 4 ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
            {facts.map(([k, v]) => <div key={k} className="border-t border-ink/15 pt-4"><dt className="text-[13px] text-muted">{k}</dt><dd className="mt-1 font-medium">{v}</dd></div>)}
          </dl>
        </div>
      )}
      <ScreensStrip p={p} />
      <section className="py-20 lg:py-28">
        <div className="dl-container grid gap-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-16">
            {p.challenge && <Block label="The problem"><Rich html={p.challenge} /></Block>}
            {p.solution && <Block label="What I built"><Rich html={p.solution} /></Block>}
            {p.results && <Block label="Outcome"><Rich html={p.results} /></Block>}
          </div>
          <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
            {p.metrics?.length > 0 && <div className="dl-card grid grid-cols-2 gap-6 p-7">{p.metrics.map((m) => <div key={m.label}><p className="font-heading text-[2.2rem] font-medium leading-none tracking-[-0.045em]">{m.value}</p><p className="mt-2 text-[13px] text-muted">{m.label}</p></div>)}</div>}
            {p.stack?.length > 0 && <Block label="Stack"><div className="flex flex-wrap gap-1.5">{p.stack.map((t) => <span key={t} className="dl-chip !bg-surface !text-[13px] shadow-inset">{t}</span>)}</div></Block>}
            {p.testimonial?.quote && <figure className="tone-ink rounded-card p-7"><blockquote className="font-heading text-[1.2rem] font-medium leading-snug tracking-[-0.02em]">“{p.testimonial.quote}”</blockquote><figcaption className="mt-5 text-sm text-muted">{p.testimonial.author}{p.testimonial.role && `, ${p.testimonial.role}`}</figcaption></figure>}
          </aside>
        </div>
      </section>
      {p.gallery?.length > 0 && (
        <section className="pb-24"><div className="dl-container grid gap-4 md:grid-cols-2">
          {p.gallery.map((g, i) => <figure key={i} className={cx("dl-reveal", i % 3 === 0 && "md:col-span-2")}><Img src={g.image} alt={g.caption} className="w-full rounded-card object-cover shadow-card" />{g.caption && <figcaption className="mt-3 text-[13px] text-muted">{g.caption}</figcaption>}</figure>)}
        </div></section>
      )}
      {next && (
        <div className="dl-container">
          <Link to={`/work/${next.slug}`} className="tone-ink group relative block overflow-hidden rounded-card">
            <ProjectCover p={next} className="absolute inset-0 h-full w-full object-cover opacity-30 grayscale transition duration-[1200ms] group-hover:scale-105 group-hover:opacity-50 group-hover:grayscale-0" />
            <div className="relative flex items-center justify-between gap-6 p-8 sm:p-14">
              <div><p className="text-sm text-muted">Next project</p><p className="mt-3 font-heading text-[2.6rem] font-medium leading-none tracking-[-0.05em] transition duration-700 group-hover:translate-x-2 sm:text-[4.5rem]">{next.title}</p></div>
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition duration-500 group-hover:-rotate-45"><Icon name="arrow-right" size={24} /></span>
            </div>
          </Link>
        </div>
      )}
      {all && all.length > 2 && <Related title="More work" href="/work"><div className="grid gap-4 md:grid-cols-3">{all.filter((x) => x.slug !== p.slug && x.slug !== next?.slug).slice(0, 3).map((x, i) => <ProjectCard key={x.slug} p={x} i={i} />)}</div></Related>}
      <Cta data={CTA} />
    </>
  );
}

/** Thin bar across the top showing how far through the article you are. */
function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => { const h = document.documentElement; setP(Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))); };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-accent" style={{ transform: `scaleX(${p})` }} />;
}

/* ------------------------------------------------------------------ post --- */
export function PostDetail() {
  const { slug = "" } = useParams();
  const { post: p, related, status } = usePost(slug);
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);
  const [toc, setToc] = useState<TocItem[]>([]);
  const onToc = useCallback((t: TocItem[]) => setToc(t), []);
  const active = useActiveHeading(toc.map((t) => t.id));
  useSeo(p ? postMeta(p, theme) : null);
  useReveal(p);
  if (status === "loading") return <Loading />;
  if (!p) return <NotFound />;
  const url = canonicalUrl(`/writing/${p.slug}`);
  const share: [string, string, string][] = [
    ["twitter", `https://twitter.com/intent/tweet?text=${encodeURIComponent(p.title)}&url=${encodeURIComponent(url)}`, "Share on X"],
    ["linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "Share on LinkedIn"],
    ["message-circle", `https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}`, "Share on WhatsApp"],
  ];
  const btn = "flex h-10 w-10 items-center justify-center rounded-full bg-surface shadow-inset transition hover:bg-ink hover:text-paper";
  return (
    <>
      <ReadingProgress />
      <article>
        <Shell>
          <div className="mx-auto max-w-4xl text-center">
            <div className="flex justify-center"><Crumbs items={[["Writing", "/writing"], [p.category || (p.type === "article" ? "Article" : "Blog")]]} /></div>
            <h1 className="animate-rise text-[2.6rem] leading-[1.02] tracking-[-0.045em] sm:text-[3.8rem] lg:text-[4.6rem]">{p.title}</h1>
            {p.excerpt && <p className="dl-lead mx-auto mt-7 !max-w-2xl animate-rise [animation-delay:100ms]">{p.excerpt}</p>}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[14px] text-muted animate-rise [animation-delay:180ms]">
              <span className="flex items-center gap-2.5"><Img src={p.authorImage || theme.mark} alt="" className="h-9 w-9 rounded-full bg-primary object-cover" /><span className="font-medium text-ink">{p.authorName || theme.profile?.name}</span></span>
              <span>{fmtDate(p.publishedAt)}</span><span>{p.readingMinutes || readingMinutes(p.body)} min read</span>{typeof p.views === "number" && p.views > 0 && <span>{p.views.toLocaleString()} reads</span>}
            </div>
          </div>
        </Shell>
        {p.coverImage && <div className="dl-container max-w-6xl"><Img src={p.coverImage} alt="" eager className="aspect-[16/8] w-full rounded-card object-cover shadow-card" /></div>}
        <div className="dl-container grid max-w-6xl gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_220px] lg:py-20">
          <div className="mx-auto w-full max-w-3xl">
            <PostBody html={p.body} onToc={onToc} />
            {p.tags?.length > 0 && <div className="mt-14 flex flex-wrap gap-1.5 border-t border-ink/10 pt-8">{p.tags.map((t) => <span key={t} className="dl-chip">#{t}</span>)}</div>}
            <div className="dl-card mt-10 flex items-center gap-5 p-6">
              <img src={assetUrl(theme.mark)} alt="" className="h-16 w-16 shrink-0 rounded-full bg-primary" />
              <div><p className="font-heading text-lg font-medium tracking-[-0.02em]">Written by {theme.profile?.name}</p><p className="text-sm text-muted">{theme.tagline}</p><Link to="/about" className="dl-link mt-1.5 inline-block text-sm font-medium">More about me</Link></div>
            </div>
          </div>
          <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
            {toc.length > 1 && (
              <nav aria-label="On this page" className="hidden lg:block">
                <p className="text-[13px] text-muted">On this page</p>
                <ul className="mt-3 space-y-0.5 border-l border-ink/10">
                  {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className={cx("-ml-px block border-l py-1.5 pl-3.5 text-[13.5px] leading-snug transition", active === t.id ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink")}>{t.text}</a></li>)}
                </ul>
              </nav>
            )}
            <div>
              <p className="text-[13px] text-muted">Share</p>
              <div className="mt-3 flex gap-2">
                {share.map(([icon, href, label]) => <a key={icon} href={href} target="_blank" rel="noreferrer" aria-label={label} className={btn}><Icon name={icon} size={16} /></a>)}
                <button type="button" aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }); }} className={btn}><Icon name={copied ? "check" : "link"} size={16} /></button>
              </div>
            </div>
          </aside>
        </div>
      </article>
      {related.length > 0 && <Related title="Keep reading" href="/writing"><div className="grid gap-4 md:grid-cols-3">{related.map((x, i) => <PostCard key={x.slug} p={x} i={i} />)}</div></Related>}
      <Newsletter data={{ ...getSectionDef("newsletter")!.defaults }} />
    </>
  );
}
