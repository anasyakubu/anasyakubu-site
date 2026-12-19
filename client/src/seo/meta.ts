/**
 * Page metadata: one PageMeta object per route, turned into <head> tags.
 * The same builders run in the browser (useSeo) and at build time (prerender),
 * so the HTML crawlers download and the live page always agree.
 */
import type { Page, PageSection, Post, Project, Service, Theme } from "../lib/types";
import { SEO, absoluteUrl, canonicalUrl } from "./config";
import * as schema from "./schema";

export interface Crumb { name: string; path: string }
export interface PageMeta {
  title: string;               // full <title>
  description: string;
  path: string;                // canonical path
  image?: string;              // absolute or site-relative
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
  article?: { published?: string; modified?: string; section?: string; tags?: string[]; author?: string };
  jsonLd?: object[];
}

export interface HeadTag { tag: "title" | "meta" | "link" | "script"; attrs?: Record<string, string>; text?: string }

/* ------------------------------------------------------------------ text --- */

/** Plain text from HTML or CMS markup (`*emphasis*`), collapsed and trimmed. */
export function plain(s?: string): string {
  return String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
}

/** Cut at a word boundary near `max` characters. */
export function clip(s: string, max = 160): string {
  const t = plain(s);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,;:—–-]+$/, "") + "…";
}

const joinTitle = (a?: string, b?: string) => [a, b].map((x) => plain(x)).filter(Boolean).join(" ");

export function fullTitle(theme: Theme, title?: string): string {
  const suffix = theme.seo?.titleSuffix || theme.siteName;
  const t = plain(title);
  if (!t) return `${theme.siteName} — ${plain(theme.tagline)}`;
  return t.toLowerCase().includes(suffix.toLowerCase()) ? t : `${t} | ${suffix}`;
}

const siteDescription = (theme: Theme) => clip(theme.seo?.metaDescription || `${theme.siteName} — ${theme.tagline}`);

/** Social image for a page: its own, then the page-specific card, then the site default. */
function imageFor(theme: Theme, own?: string, slug?: string) {
  if (own) return { image: own };
  if (slug && SEO.pageImages[slug]) return { image: SEO.pageImages[slug], imageWidth: 1200, imageHeight: 630 };
  const t = theme.seo?.ogImage;
  if (t && t !== SEO.defaultImage.path) return { image: t };
  return { image: SEO.defaultImage.path, imageWidth: SEO.defaultImage.width, imageHeight: SEO.defaultImage.height };
}

/* -------------------------------------------------------------- builders --- */

const PAGE_TYPES: Record<string, string> = { about: "AboutPage", contact: "ContactPage", work: "CollectionPage", services: "CollectionPage", writing: "CollectionPage" };

function heroOf(page: Page): Record<string, any> | undefined {
  return page.sections?.find((s) => !s.hidden && (s.type === "hero" || s.type === "pageHero"))?.data;
}

/** FAQ entries that are visible on the page. */
function faqOf(page: Page): { q: string; a: string }[] {
  return (page.sections || []).filter((s: PageSection) => s.type === "faq" && !s.hidden)
    .flatMap((s) => (s.data.items || []) as { question?: string; q?: string; answer?: string; a?: string }[])
    .map((i) => ({ q: plain(i.question || i.q), a: plain(i.answer || i.a) })).filter((i) => i.q && i.a);
}

export function pageMeta(page: Page, theme: Theme): PageMeta {
  const slug = page.isHome ? "home" : page.slug;
  const path = page.isHome ? "/" : `/${page.slug}`;
  const hero = heroOf(page);
  const heading = joinTitle(hero?.title, hero?.titleAccent) || page.title;
  const title = page.isHome ? (page.seo?.title ? fullTitle(theme, page.seo.title) : fullTitle(theme)) : fullTitle(theme, page.seo?.title || page.title);
  const description = clip(page.seo?.description || hero?.text || hero?.intro || theme.seo?.metaDescription || heading);
  const crumbs: Crumb[] = page.isHome ? [] : [{ name: "Home", path: "/" }, { name: page.title, path }];
  const faq = faqOf(page);
  const img = imageFor(theme, page.seo?.image, slug);
  const ld: object[] = [
    schema.webPage({ type: page.isHome ? "WebPage" : PAGE_TYPES[slug] || "WebPage", path, name: plain(page.seo?.title || heading), description, image: img.image, isHome: !!page.isHome, modified: page.updatedAt }),
  ];
  if (page.isHome) ld.unshift(schema.person(theme), schema.website(theme));
  if (slug === "about") ld.push(schema.person(theme));
  if (crumbs.length) ld.push(schema.breadcrumbs(crumbs));
  if (faq.length) ld.push(schema.faq(path, faq));
  return { title, description, path, ...img, imageAlt: page.isHome ? SEO.defaultImage.alt : `${plain(page.title)} — ${theme.siteName}`, type: page.isHome ? "profile" : "website", jsonLd: ld };
}

export function projectMeta(p: Project, theme: Theme): PageMeta {
  const path = `/work/${p.slug}`;
  const description = clip(p.seo?.description || p.summary);
  const crumbs: Crumb[] = [{ name: "Home", path: "/" }, { name: "Work", path: "/work" }, { name: p.title, path }];
  const image = p.seo?.image || p.coverImage;
  return {
    title: fullTitle(theme, p.seo?.title || `${p.title}${p.industry ? ` — ${p.industry}` : ""} case study`),
    description, path, ...(image ? { image } : imageFor(theme)), imageAlt: `${p.title} — project by ${theme.siteName}`, type: "article",
    jsonLd: [schema.project(p, path, description), schema.breadcrumbs(crumbs)],
  };
}

export function serviceMeta(s: Service, theme: Theme): PageMeta {
  const path = `/services/${s.slug}`;
  const description = clip(s.seo?.description || s.summary);
  const crumbs: Crumb[] = [{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: s.title, path }];
  return {
    title: fullTitle(theme, s.seo?.title || `${s.title} services`),
    description, path, ...imageFor(theme, s.seo?.image || s.image, "services"), imageAlt: `${s.title} — ${theme.siteName}`, type: "website",
    jsonLd: [schema.service(s, path, description), schema.breadcrumbs(crumbs)],
  };
}

export function postMeta(p: Post, theme: Theme): PageMeta {
  const path = `/writing/${p.slug}`;
  const description = clip(p.seo?.description || p.excerpt || p.body);
  const crumbs: Crumb[] = [{ name: "Home", path: "/" }, { name: "Writing", path: "/writing" }, { name: p.title, path }];
  const image = p.seo?.image || p.coverImage;
  const author = p.authorName || theme.profile?.name || theme.siteName;
  return {
    title: fullTitle(theme, p.seo?.title || p.title), description, path,
    ...(image ? { image } : imageFor(theme, undefined, "writing")), imageAlt: plain(p.title), type: "article",
    article: { published: p.publishedAt, modified: p.updatedAt || p.publishedAt, section: p.category, tags: p.tags, author },
    jsonLd: [schema.article(p, theme, path, description, image), schema.breadcrumbs(crumbs)],
  };
}

export function notFoundMeta(theme: Theme, path: string): PageMeta {
  return { title: fullTitle(theme, "Page not found"), description: siteDescription(theme), path, noindex: true, ...imageFor(theme) };
}

/* ------------------------------------------------------------------ head --- */

/** Turn PageMeta into the list of head tags. */
export function headTags(m: PageMeta, theme: Theme, opts: { indexable?: boolean } = {}): HeadTag[] {
  const url = canonicalUrl(m.path);
  const img = absoluteUrl(m.image ? resolveAsset(m.image) : SEO.defaultImage.path);
  const robots = m.noindex || opts.indexable === false ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  const meta = (attrs: Record<string, string | undefined>): HeadTag | null => (Object.values(attrs).some((v) => v === undefined || v === "") ? null : { tag: "meta", attrs: attrs as Record<string, string> });
  const author = m.article?.author || theme.profile?.name || theme.siteName;
  const tags: (HeadTag | null)[] = [
    { tag: "title", text: m.title },
    meta({ name: "description", content: m.description }),
    meta({ name: "robots", content: robots }),
    meta({ name: "author", content: author }),
    { tag: "link", attrs: { rel: "canonical", href: url } },
    meta({ property: "og:site_name", content: theme.siteName }),
    meta({ property: "og:locale", content: SEO.locale }),
    meta({ property: "og:type", content: m.type || "website" }),
    meta({ property: "og:title", content: m.title }),
    meta({ property: "og:description", content: m.description }),
    meta({ property: "og:url", content: url }),
    meta({ property: "og:image", content: img }),
    img.startsWith("https://") ? meta({ property: "og:image:secure_url", content: img }) : null,
    m.imageWidth ? meta({ property: "og:image:width", content: String(m.imageWidth) }) : null,
    m.imageHeight ? meta({ property: "og:image:height", content: String(m.imageHeight) }) : null,
    meta({ property: "og:image:alt", content: m.imageAlt || m.title }),
    ...(m.type === "article" && m.article ? [
      meta({ property: "article:published_time", content: m.article.published }),
      meta({ property: "article:modified_time", content: m.article.modified }),
      meta({ property: "article:section", content: m.article.section }),
      meta({ property: "article:author", content: author }),
      ...(m.article.tags || []).slice(0, 6).map((t) => meta({ property: "article:tag", content: t })),
    ] : []),
    meta({ name: "twitter:card", content: "summary_large_image" }),
    meta({ name: "twitter:title", content: m.title }),
    meta({ name: "twitter:description", content: m.description }),
    meta({ name: "twitter:image", content: img }),
    meta({ name: "twitter:image:alt", content: m.imageAlt || m.title }),
    SEO.twitterHandle ? meta({ name: "twitter:site", content: SEO.twitterHandle }) : null,
    SEO.twitterHandle ? meta({ name: "twitter:creator", content: SEO.twitterHandle }) : null,
    ...(m.jsonLd || []).map((o): HeadTag => ({ tag: "script", attrs: { type: "application/ld+json", "data-seo": "" }, text: jsonLd(o) })),
  ];
  return tags.filter((t): t is HeadTag => !!t);
}

/** Stored asset paths (/uploads/...) are served by the API host; everything else by the site. */
let assetResolver: (p: string) => string = (p) => p;
export const setAssetResolver = (fn: (p: string) => string) => { assetResolver = fn; };
const resolveAsset = (p: string) => assetResolver(p);

/** JSON for a <script> tag: escapes "<" so content can never close the tag. */
export const jsonLd = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Head tags as an HTML string (build time). */
export function headHtml(tags: HeadTag[]): string {
  return tags.map((t) => {
    const a = Object.entries(t.attrs || {}).map(([k, v]) => (v === "" ? ` ${k}` : ` ${k}="${escAttr(v)}"`)).join("");
    if (t.tag === "meta" || t.tag === "link") return `<${t.tag}${a} />`;
    if (t.tag === "script") return `<script${a}>${t.text || ""}</script>`;
    return `<title>${escText(t.text || "")}</title>`;
  }).join("\n    ");
}

/** Apply head tags to the live document (browser). Replaces what the previous page set. */
export function applyHead(tags: HeadTag[]) {
  const head = document.head;
  head.querySelectorAll("[data-seo]").forEach((n) => n.remove());
  // Tags written by the prerender (or index.html) for the same keys are replaced too.
  const keyOf = (el: Element) => el.getAttribute("name") || el.getAttribute("property") || (el.getAttribute("rel") === "canonical" ? "canonical" : "");
  const managed = new Set(tags.filter((t) => t.tag !== "title" && t.tag !== "script").map((t) => (t.attrs?.name || t.attrs?.property || (t.attrs?.rel === "canonical" ? "canonical" : ""))));
  head.querySelectorAll("meta[name],meta[property],link[rel=canonical]").forEach((el) => {
    const k = keyOf(el);
    if ((managed.has(k) || /^(og:|twitter:|article:)/.test(k) || k === "robots" || k === "canonical") && !/verification/.test(k)) el.remove();
  });
  head.querySelectorAll('script[type="application/ld+json"]').forEach((n) => n.remove());
  for (const t of tags) {
    if (t.tag === "title") { document.title = t.text || ""; continue; }
    const el = document.createElement(t.tag);
    Object.entries(t.attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
    el.setAttribute("data-seo", "");
    if (t.text) el.textContent = t.text;
    head.appendChild(el);
  }
}
