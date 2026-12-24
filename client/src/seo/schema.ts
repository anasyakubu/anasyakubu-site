/**
 * Schema.org JSON-LD. Every entity describes something visible on the page.
 * Stable @id values link the person, the website and each page together.
 * No ratings, reviews, prices or counts are invented: only CMS content is used.
 */
import type { Post, Project, Service, Theme } from "../lib/types";
import { SEO, absoluteUrl, canonicalUrl } from "./config";
import type { Crumb } from "./meta";

const ID = {
  person: () => `${SEO.siteUrl}/#person`,
  website: () => `${SEO.siteUrl}/#website`,
  page: (path: string) => `${canonicalUrl(path)}#webpage`,
};
const clean = <T extends Record<string, unknown>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length))) as T;
const strip = (s?: string) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const iso = (d?: string) => { const t = Date.parse(d || ""); return Number.isNaN(t) ? undefined : new Date(t).toISOString(); };

export function person(theme: Theme) {
  const p = theme.profile || ({} as Theme["profile"]);
  const sameAs = Object.values(theme.socialLinks || {}).filter((u) => /^https?:\/\//.test(u));
  const [city, country] = (p.location || "").split(",").map((s) => s.trim());
  return clean({
    "@context": "https://schema.org", "@type": "Person", "@id": ID.person(),
    name: p.name || theme.siteName, url: SEO.siteUrl + "/",
    image: theme.mark ? absoluteUrl(theme.mark) : undefined,
    jobTitle: strip(theme.tagline).replace(/\s*·\s*/g, ", "),
    description: strip(theme.seo?.metaDescription),
    email: theme.contactInfo?.email ? `mailto:${theme.contactInfo.email}` : undefined,
    address: city ? clean({ "@type": "PostalAddress", addressLocality: city, addressCountry: country }) : undefined,
    sameAs,
  });
}

export function website(theme: Theme) {
  return clean({
    "@context": "https://schema.org", "@type": "WebSite", "@id": ID.website(),
    url: SEO.siteUrl + "/", name: theme.siteName, description: strip(theme.seo?.metaDescription),
    inLanguage: SEO.language, publisher: { "@id": ID.person() },
  });
}

export function webPage(o: { type: string; path: string; name: string; description: string; image?: string; isHome: boolean; modified?: string }) {
  return clean({
    "@context": "https://schema.org", "@type": o.type, "@id": ID.page(o.path),
    url: canonicalUrl(o.path), name: o.name, description: o.description, inLanguage: SEO.language,
    isPartOf: { "@id": ID.website() },
    about: o.isHome || o.type === "AboutPage" ? { "@id": ID.person() } : undefined,
    mainEntity: o.type === "AboutPage" ? { "@id": ID.person() } : undefined,
    primaryImageOfPage: o.image ? { "@type": "ImageObject", url: absoluteUrl(o.image) } : undefined,
    dateModified: iso(o.modified),
  });
}

export function breadcrumbs(items: Crumb[]) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: canonicalUrl(c.path) })),
  };
}

export function faq(path: string, items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org", "@type": "FAQPage", "@id": `${canonicalUrl(path)}#faq`,
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}

/** A case study: the work itself, created by the site owner. */
export function project(p: Project, path: string, description: string) {
  return clean({
    "@context": "https://schema.org", "@type": "CreativeWork", "@id": `${canonicalUrl(path)}#work`,
    name: p.title, headline: p.title, description, url: canonicalUrl(path),
    image: (() => { const imgs = [p.coverImage, ...(p.screens || []).map((s) => s.image)].filter(Boolean).slice(0, 6).map((u) => absoluteUrl(u)); return imgs.length > 1 ? imgs : imgs[0]; })(),
    creator: { "@id": ID.person() }, author: { "@id": ID.person() },
    dateCreated: /^\d{4}$/.test(p.year || "") ? p.year : undefined,
    genre: p.industry || undefined, keywords: [...(p.services || []), ...(p.stack || [])].join(", ") || undefined,
    sameAs: [p.liveUrl, p.repoUrl].filter((u) => /^https?:\/\//.test(u || "")),
    isPartOf: { "@id": ID.website() }, inLanguage: SEO.language,
    mainEntityOfPage: { "@id": ID.page(path) },
    publisher: { "@id": ID.person() },
  });
}

export function service(s: Service, path: string, description: string) {
  return clean({
    "@context": "https://schema.org", "@type": "Service", "@id": `${canonicalUrl(path)}#service`,
    name: s.title, serviceType: s.title, description, url: canonicalUrl(path),
    provider: { "@id": ID.person() },
    areaServed: "Worldwide",
    hasOfferCatalog: s.deliverables?.length ? { "@type": "OfferCatalog", name: `${s.title} — what's included`, itemListElement: s.deliverables.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d } })) } : undefined,
  });
}

export function article(p: Post, theme: Theme, path: string, description: string, image?: string) {
  return clean({
    "@context": "https://schema.org", "@type": p.type === "article" ? "TechArticle" : "BlogPosting", "@id": `${canonicalUrl(path)}#article`,
    headline: p.title.slice(0, 110), description, url: canonicalUrl(path),
    image: image ? [absoluteUrl(image)] : undefined,
    datePublished: iso(p.publishedAt), dateModified: iso(p.updatedAt || p.publishedAt),
    author: p.authorName && p.authorName !== theme.profile?.name ? { "@type": "Person", name: p.authorName } : { "@id": ID.person() },
    publisher: { "@id": ID.person() },
    mainEntityOfPage: { "@id": ID.page(path) }, isPartOf: { "@id": ID.website() },
    articleSection: p.category || undefined, keywords: p.tags?.join(", ") || undefined, inLanguage: SEO.language,
    wordCount: strip(p.body).split(" ").filter(Boolean).length || undefined,
  });
}
