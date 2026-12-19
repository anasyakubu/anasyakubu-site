/**
 * The single source of truth for site-wide SEO settings.
 *
 * Content (titles, descriptions, social links, profile) comes from the CMS theme
 * and pages. This file only holds what the CMS doesn't: the production domain,
 * verification codes, indexing switches and crawler policy. Each value can be
 * overridden with an environment variable at build time (see .env.example).
 */

const env = (typeof import.meta !== "undefined" && import.meta.env) || ({} as Record<string, string | undefined>);
const pick = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export interface SeoConfig {
  /** Preferred (canonical) origin, no trailing slash. All canonical, Open Graph and sitemap URLs use it. */
  siteUrl: string;
  /** Other origins that serve the same build. They canonicalise to siteUrl. */
  mirrorUrls: string[];
  /** BCP 47 language for <html lang> and content-language. */
  language: string;
  /** Open Graph locale. */
  locale: string;
  /** Default social image, served by this site. 1200×630. */
  defaultImage: { path: string; width: number; height: number; alt: string };
  /** Images made for specific pages (public/og/<slug>.png). Keyed by page slug ("home" for /). */
  pageImages: Record<string, string>;
  /** Search engine verification codes (meta tags). Leave empty to omit. */
  verification: { google?: string; bing?: string; yandex?: string };
  /** Official X handle including @, only if the account exists. */
  twitterHandle?: string;
  /**
   * AI crawler policy. "search" covers AI search and user-requested fetching (OAI-SearchBot,
   * ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User).
   * "training" covers model-training crawlers and tokens (GPTBot, ClaudeBot, Google-Extended,
   * Applebot-Extended, CCBot, meta-externalagent). See SEO-IMPLEMENTATION.md.
   */
  ai: { search: "allow" | "block"; training: "allow" | "block" };
}

export const SEO: SeoConfig = {
  siteUrl: (pick(env.VITE_SITE_URL) || "https://anasyakubu.vercel.app").replace(/\/+$/, ""),
  mirrorUrls: (pick(env.VITE_SITE_MIRRORS) || "https://anasyakubu.netlify.app").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean),
  language: "en",
  locale: "en_NG",
  defaultImage: { path: "/og/default.png", width: 1200, height: 630, alt: "Anas Yakubu — backend engineer, cloud engineer and software developer" },
  pageImages: { home: "/og/home.png", about: "/og/about.png", work: "/og/work.png", services: "/og/services.png", writing: "/og/writing.png", contact: "/og/contact.png", book: "/og/book.png" },
  verification: { google: pick(env.VITE_GOOGLE_SITE_VERIFICATION), bing: pick(env.VITE_BING_SITE_VERIFICATION), yandex: pick(env.VITE_YANDEX_VERIFICATION) },
  twitterHandle: pick(env.VITE_TWITTER_HANDLE),
  ai: {
    search: pick(env.VITE_AI_SEARCH) === "block" ? "block" : "allow",
    // The site has never blocked training crawlers, so "allow" keeps today's behaviour. Set VITE_AI_TRAINING=block to opt out.
    training: pick(env.VITE_AI_TRAINING) === "block" ? "block" : "allow",
  },
};

/** Absolute URL on the canonical origin. Leaves absolute URLs alone. */
export function absoluteUrl(pathOrUrl?: string): string {
  if (!pathOrUrl) return SEO.siteUrl + "/";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  if (pathOrUrl.startsWith("//")) return "https:" + pathOrUrl;
  return SEO.siteUrl + (pathOrUrl.startsWith("/") ? "" : "/") + pathOrUrl;
}

/** Canonical form of a path: lowercase-insensitive routes stay as given, no trailing slash, no query or hash. */
export function canonicalPath(path: string): string {
  const p = (path.split(/[?#]/)[0] || "/").replace(/\/{2,}/g, "/");
  if (p === "/" || p === "") return "/";
  return p.replace(/\/+$/, "");
}

export const canonicalUrl = (path: string) => SEO.siteUrl + (canonicalPath(path) === "/" ? "/" : canonicalPath(path));
