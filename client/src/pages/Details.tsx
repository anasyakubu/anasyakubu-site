import { useCallback, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { fmtDate, readingMinutes, useEntry, useList, usePost } from "../content/collections";
import { getSectionDef } from "../content/sections";
import { Icon } from "../components/ui/Icon";
import { Arrow, Img, Rich, Skeleton, StatusPill, useSeo } from "../components/site/ui";
import { PostCard, ProjectCard, ServiceCard } from "../components/sections/Collections";
import { Cta, Newsletter } from "../components/sections/Blocks";
import { PostBody, useActiveHeading, type TocItem } from "../components/site/PostBody";
import { useTheme } from "../theme/ThemeContext";
import { assetUrl } from "../lib/api";
import { cx } from "../lib/utils";
import { useReveal } from "./reveal";
import NotFound from "./NotFound";

const CTA = { ...getSectionDef("cta")!.defaults };
function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("grain relative pb-14 pt-12 lg:pt-16", className)}><div className="dl-container relative z-[2]">{children}</div></section>;
}
function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">
      {items.map(([label, href], i) => <span key={i} className="flex items-center gap-1.5">{i > 0 && <span>/</span>}{href ? <Link to={href} className="hover:text-ink">{label}</Link> : <span className="text-ink">{label}</span>}</span>)}
    </nav>
  );
}
const Loading = () => <Shell><Skeleton className="h-6 w-40" /><Skeleton className="mt-6 h-20 w-3/4" /><Skeleton className="mt-8 h-80 w-full" /></Shell>;
function Related({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <section className="tone-subtle grain border-t-2 border-ink py-20">
      <div className="dl-container relative z-[2]">
        <div className="mb-10 flex items-end justify-between gap-6"><h2 className="dl-h2">{title}</h2><Link to={href} className="group dl-btn-secondary hidden sm:inline-flex">See all<Arrow /></Link></div>
        {children}
      </div>
    </section>
  );
}
const Block = ({ label, children }: { label: string; children: ReactNode }) => <div className="dl-reveal"><p className="dl-eyebrow">{label}</p><div className="mt-4">{children}</div></div>;

/* --------------------------------------------------------------- service --- */
export function ServiceDetail() {
  const { slug = "" } = useParams();
  const { item: s, status } = useEntry("services", slug);
  const all = useList("services");
  useSeo(s?.seo?.title || s?.title, s?.seo?.description || s?.summary, s?.seo?.image || s?.image);
  useReveal(s);
  if (status === "loading") return <Loading />;
  if (!s) return <NotFound />;
  return (
    <>
      <Shell>
        <Crumbs items={[["Home", "/"], ["Services", "/services"], [s.title]]} />
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-sun text-[#111010] shadow-hard-sm"><Icon name={s.icon} size={24} strokeWidth={2} /></span>
            <h1 className="dl-h1 mt-6">{s.title}</h1>
            <p className="dl-lead mt-6">{s.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to={`/book?type=${s.bookingType || "project"}`} className="group dl-btn-primary">Book a call about this<Arrow /></Link><Link to="/contact" className="dl-btn-secondary">Send a message</Link></div>
          </div>
          <aside className="dl-card-hard p-6">
            {s.startingPrice && <div className="border-b-2 border-dashed border-ink/20 pb-4"><p className="font-mono text-[11px] uppercase tracking-wider text-muted">Starting from</p><p className="font-heading text-3xl font-extrabold">{s.startingPrice}</p></div>}
            {s.duration && <div className="border-b-2 border-dashed border-ink/20 py-4"><p className="font-mono text-[11px] uppercase tracking-wider text-muted">Typical timeline</p><p className="font-semibold">{s.duration}</p></div>}
            {s.deliverables?.length > 0 && <div className="pt-4"><p className="font-mono text-[11px] uppercase tracking-wider text-muted">You get</p><ul className="mt-3 space-y-2">{s.deliverables.map((d) => <li key={d} className="flex gap-2 text-[15px]"><Icon name="check" size={17} strokeWidth={2.6} className="mt-0.5 shrink-0 text-primary dark:text-sun" />{d}</li>)}</ul></div>}
          </aside>
        </div>
      </Shell>
      <section className="border-t-2 border-ink py-16">
        <div className="dl-container grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Rich html={s.body} />
          {s.features?.length > 0 && <Block label="What's included"><div className="flex flex-wrap gap-2">{s.features.map((f) => <span key={f} className="dl-chip !text-[12px]">{f}</span>)}</div></Block>}
        </div>
      </section>
      {all && all.length > 1 && <Related title="Other services" href="/services"><div className="grid gap-6 md:grid-cols-3">{all.filter((x) => x.slug !== s.slug).slice(0, 3).map((x, i) => <ServiceCard key={x.slug} s={x} i={i} />)}</div></Related>}
      <Cta data={CTA} />
    </>
  );
}

/* --------------------------------------------------------------- project --- */
export function ProjectDetail() {
  const { slug = "" } = useParams();
  const { item: p, status } = useEntry("projects", slug);
  const all = useList("projects");
  useSeo(p?.seo?.title || p?.title, p?.seo?.description || p?.summary, p?.seo?.image || p?.coverImage);
  useReveal(p);
  if (status === "loading") return <Loading />;
  if (!p) return <NotFound />;
  const facts: [string, string][] = ([["Context", p.client], ["Category", p.industry], ["Role", p.role], ["Year", p.year]] as [string, string][]).filter(([, v]) => v);
  const idx = (all || []).findIndex((x) => x.slug === p.slug);
  const next = all && all.length > 1 ? all[(idx + 1) % all.length] : null;
  return (
    <>
      <Shell className="!pb-10">
        <Crumbs items={[["Home", "/"], ["Work", "/work"], [p.title]]} />
        <div className="flex flex-wrap items-center gap-2">{p.status && <StatusPill status={p.status} />}{p.services?.map((s) => <span key={s} className="dl-chip">{s}</span>)}</div>
        <h1 className="dl-h1 mt-6 max-w-5xl">{p.title}</h1>
        <p className="dl-lead mt-6 max-w-3xl">{p.summary}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" className="group dl-btn-primary"><Icon name="globe" size={16} />Visit the live site<Arrow /></a>}
          {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="dl-btn-secondary"><Icon name="github" size={16} />Source code</a>}
        </div>
      </Shell>
      <div className="dl-container">
        <div className="overflow-hidden rounded-[calc(var(--dl-radius)*1.6)] border-2 border-ink shadow-hard-lg"><Img src={p.coverImage} alt={p.title} eager className="aspect-[16/8.5] w-full object-cover" /></div>
        {facts.length > 0 && (
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--dl-radius)] border-2 border-ink bg-ink lg:grid-cols-4">
            {facts.map(([k, v]) => <div key={k} className="bg-surface p-5"><dt className="font-mono text-[10px] uppercase tracking-wider text-muted">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}
          </dl>
        )}
      </div>
      <section className="py-16 lg:py-20">
        <div className="dl-container grid gap-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-14">
            {p.challenge && <Block label="The problem"><Rich html={p.challenge} /></Block>}
            {p.solution && <Block label="What I built"><Rich html={p.solution} /></Block>}
            {p.results && <Block label="Outcome"><Rich html={p.results} /></Block>}
          </div>
          <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
            {p.metrics?.length > 0 && <div className="dl-card-hard grid grid-cols-2 gap-5 p-6">{p.metrics.map((m) => <div key={m.label}><p className="font-heading text-3xl font-extrabold tracking-tight">{m.value}</p><p className="font-mono text-[10px] uppercase tracking-wider text-muted">{m.label}</p></div>)}</div>}
            {p.stack?.length > 0 && <Block label="Stack"><div className="flex flex-wrap gap-1.5">{p.stack.map((t) => <span key={t} className="rounded-lg border-[1.5px] border-ink/70 bg-surface px-2.5 py-1 font-mono text-[12px]">{t}</span>)}</div></Block>}
            {p.testimonial?.quote && <figure className="rounded-[var(--dl-radius)] border-2 border-ink bg-sun p-6 text-[#111010] shadow-hard"><blockquote className="font-heading text-lg font-bold leading-snug">“{p.testimonial.quote}”</blockquote><figcaption className="mt-4 text-sm">{p.testimonial.author}{p.testimonial.role && ` · ${p.testimonial.role}`}</figcaption></figure>}
          </aside>
        </div>
      </section>
      {p.gallery?.length > 0 && (
        <section className="pb-20"><div className="dl-container grid gap-6 md:grid-cols-2">
          {p.gallery.map((g, i) => <figure key={i} className={cx("dl-reveal", i % 3 === 0 && "md:col-span-2")}><Img src={g.image} alt={g.caption} className="w-full rounded-[var(--dl-radius)] border-2 border-ink object-cover shadow-hard" />{g.caption && <figcaption className="mt-3 font-mono text-xs text-muted">{g.caption}</figcaption>}</figure>)}
        </div></section>
      )}
      {next && (
        <Link to={`/work/${next.slug}`} className="tone-ink grain group block border-y-2 border-ink">
          <div className="dl-container relative z-[2] flex items-center justify-between gap-6 py-14">
            <div><p className="dl-eyebrow">Next project</p><p className="mt-3 font-heading text-4xl font-extrabold tracking-tight transition group-hover:translate-x-2 sm:text-6xl">{next.title}</p></div>
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun text-[#111010] transition group-hover:rotate-[-45deg]"><Icon name="arrow-right" size={26} strokeWidth={2.4} /></span>
          </div>
        </Link>
      )}
      {all && all.length > 2 && <Related title="More work" href="/work"><div className="grid gap-6 md:grid-cols-3">{all.filter((x) => x.slug !== p.slug && x.slug !== next?.slug).slice(0, 3).map((x, i) => <ProjectCard key={x.slug} p={x} i={i} />)}</div></Related>}
      <Cta data={CTA} />
    </>
  );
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
  useSeo(p?.seo?.title || p?.title, p?.seo?.description || p?.excerpt, p?.seo?.image || p?.coverImage);
  useReveal(p);
  if (status === "loading") return <Loading />;
  if (!p) return <NotFound />;
  const url = window.location.href;
  const share: [string, string, string][] = [
    ["twitter", `https://twitter.com/intent/tweet?text=${encodeURIComponent(p.title)}&url=${encodeURIComponent(url)}`, "Share on X"],
    ["linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "Share on LinkedIn"],
    ["message-circle", `https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}`, "Share on WhatsApp"],
  ];
  return (
    <>
      <article>
        <Shell>
          <div className="mx-auto max-w-4xl">
            <Crumbs items={[["Home", "/"], ["Writing", "/writing"], [p.category || (p.type === "article" ? "Article" : "Blog")]]} />
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
              <span className={cx("dl-sticker !py-0.5", p.type === "article" ? "bg-rose" : "bg-sun")}>{p.type === "article" ? "Article" : "Blog"}</span>
              <span>{fmtDate(p.publishedAt)}</span><span>·</span><span>{p.readingMinutes || readingMinutes(p.body)} min read</span>{typeof p.views === "number" && p.views > 0 && <><span>·</span><span>{p.views.toLocaleString()} reads</span></>}
            </div>
            <h1 className="mt-6 text-[2.5rem] leading-[1.02] sm:text-6xl lg:text-[4.2rem]">{p.title}</h1>
            {p.excerpt && <p className="dl-lead mt-6 !max-w-3xl !text-xl">{p.excerpt}</p>}
            <div className="mt-8 flex items-center gap-3">
              <Img src={p.authorImage || theme.mark} alt="" className="h-12 w-12 rounded-full border-2 border-ink bg-primary object-cover" />
              <div><p className="font-semibold">{p.authorName || theme.profile?.name}</p><p className="text-sm text-muted">{p.authorRole || theme.profile?.role}</p></div>
            </div>
          </div>
        </Shell>
        {p.coverImage && <div className="dl-container max-w-5xl"><Img src={p.coverImage} alt="" eager className="aspect-[16/8] w-full rounded-[calc(var(--dl-radius)*1.5)] border-2 border-ink object-cover shadow-hard-lg" /></div>}
        <div className="dl-container grid max-w-6xl gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_220px]">
          <div className="mx-auto w-full max-w-3xl">
            <PostBody html={p.body} onToc={onToc} />
            {p.tags?.length > 0 && <div className="mt-14 flex flex-wrap gap-1.5 border-t-2 border-dashed border-ink/20 pt-8">{p.tags.map((t) => <span key={t} className="dl-chip">#{t}</span>)}</div>}
            <div className="mt-10 flex items-center gap-4 rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-5 shadow-hard">
              <img src={assetUrl(theme.mark)} alt="" className="h-16 w-16 shrink-0 rounded-full border-2 border-ink" />
              <div><p className="font-heading text-lg font-bold">Written by {theme.profile?.name}</p><p className="text-sm text-muted">{theme.tagline}</p><Link to="/about" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline decoration-sun decoration-2 underline-offset-4">More about me<Arrow /></Link></div>
            </div>
          </div>
          <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
            {toc.length > 1 && (
              <nav aria-label="On this page" className="hidden lg:block">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">On this page</p>
                <ul className="mt-3 space-y-1 border-l-2 border-ink/15">
                  {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className={cx("-ml-[2px] block border-l-2 py-1 pl-3 text-[13px] leading-snug transition", active === t.id ? "border-ink font-semibold text-ink" : "border-transparent text-muted hover:text-ink")}>{t.text}</a></li>)}
                </ul>
              </nav>
            )}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">Share</p>
              <div className="mt-3 flex gap-2">
                {share.map(([icon, href, label]) => <a key={icon} href={href} target="_blank" rel="noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface transition hover:bg-sun hover:text-[#111010]"><Icon name={icon} size={16} /></a>)}
                <button type="button" aria-label="Copy link" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }); }} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface transition hover:bg-sun hover:text-[#111010]"><Icon name={copied ? "check" : "link"} size={16} /></button>
              </div>
            </div>
          </aside>
        </div>
      </article>
      {related.length > 0 && <Related title="Keep reading" href="/writing"><div className="grid gap-6 md:grid-cols-3">{related.map((x, i) => <PostCard key={x.slug} p={x} i={i} />)}</div></Related>}
      <Newsletter data={{ ...getSectionDef("newsletter")!.defaults }} />
    </>
  );
}
