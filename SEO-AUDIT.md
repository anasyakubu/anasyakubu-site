# SEO audit

Audit of the portfolio as it was before this work (React + Vite single-page app on Vercel and Netlify, Express/MongoDB CMS API), with what was changed for each finding. Severity: **critical** = search engines or link previews can't see the content; **high** = clear ranking or indexing damage; **medium** = missed opportunity or quality issue; **low** = polish.

Domains: `https://anasyakubu.vercel.app` (chosen as canonical) and `https://anasyakubu.netlify.app` (mirror).

## Findings

| # | Severity | Finding | Status |
|---|----------|---------|--------|
| 1 | Critical | **Client-only rendering.** Every URL returned the same empty `index.html` (`<div id="root"></div>`) with one generic title and description. Link previews (WhatsApp, LinkedIn, X, Slack, iMessage) don't run JavaScript, so every shared link looked identical; crawlers had to render JS to find any content. | Fixed: every public page is prerendered to static HTML at build time with its own head tags and full body content, then hydrated. |
| 2 | Critical | **Soft 404s.** `vercel.json` rewrote every path to `/` and `netlify.toml` rewrote `/*` to `/index.html` with status 200, so any mistyped or deleted URL returned 200 with the home page's HTML. | Fixed: unknown URLs return the real `404.html` with HTTP 404 and `noindex`; only `/admin/*` is rewritten (to `app.html`, noindex). |
| 3 | High | **No `robots.txt` or `sitemap.xml` at the site root.** The only sitemap was the API's `/api/v1/sitemap.xml` on another domain, which Search Console won't accept for this site. | Fixed: both are generated at build time from the published content. |
| 4 | High | **Duplicate URLs.** Posts were reachable at `/writing/:slug`, `/blog/:slug` and `/articles/:slug`; `/home` duplicated `/`; the Netlify mirror duplicated the whole site. No canonical tags anywhere. | Fixed: 301 redirects to `/writing/:slug` and `/`; every page has an absolute canonical to the Vercel domain (the Netlify copy canonicalises to it). |
| 5 | High | **One description for every page.** The theme loader overwrote `<meta name="description">` with the site-wide description on every route, wiping out per-page descriptions. | Fixed: descriptions come from each page/post/project/service (SEO field → summary/excerpt → site default). |
| 6 | High | **No Open Graph `og:url`, no Twitter/X tags, relative `og:image`.** Relative image URLs are ignored by most scrapers. | Fixed: full OG + X card set with absolute URLs, image size and alt text. |
| 7 | High | **No structured data.** | Fixed: Person, WebSite, WebPage/AboutPage/ContactPage/CollectionPage, BreadcrumbList, BlogPosting/TechArticle, Service (with OfferCatalog), CreativeWork for projects, FAQPage where a page shows FAQs. All values come from visible content. |
| 8 | Medium | **1.33 MB main JavaScript bundle**, mostly from `import * as Lu from "react-icons/lu"` (every Lucide icon). Slow first load on mobile hurts Core Web Vitals. | Fixed: icons used by the site are bundled (95), the full set loads on demand; React/router split into a cached vendor chunk; syntax highlighting loads only on posts with code. Main entry chunk is now ~300 KB (plus 256 KB React vendor). |
| 9 | Medium | **API responses indexable.** JSON from the API domain could end up in search results. | Fixed: API sends `X-Robots-Tag: noindex, nofollow` and serves a disallow-all `robots.txt`. Uploaded images are left indexable. |
| 10 | Medium | **Server sitemap had no XML escaping** (a `&` in a slug would break it) and used `CLIENT_URL` (which may list several origins) as the domain. | Fixed: escaped, uses `SITE_URL`. |
| 11 | Medium | **No favicon.ico, no web app manifest, no 192/512 icons.** Only a 64 px PNG favicon. | Fixed: `favicon.ico` (16/32/48), `icon-192.png`, `icon-512.png`, maskable icon, `apple-touch-icon.png`, `manifest.webmanifest`. |
| 12 | Medium | **No social images per page.** One 1200×630 image (old design) for every page. | Fixed: eight 1200×630 cards in the current design (`/og/*.png`); posts and projects use their cover image. |
| 13 | Medium | **Admin indexable.** `/admin` served the public HTML with the default robots. | Fixed: `noindex, nofollow` meta + `X-Robots-Tag` header, disallowed in robots.txt. |
| 14 | Medium | **Thin titles on main pages** ("About · Anas Yakubu") and very short descriptions on Contact/Book (~30 chars). | Fixed in the built-in content and seed (see `SEO-KEYWORD-STRATEGY.md`). Your live database keeps whatever is saved there: update them in Admin → Pages → Settings. |
| 15 | Low | **Avatar image 293 KB** used at 32–64 px. | Fixed: 128 px copy (22 KB). |
| 16 | Low | **Post body rendered only in the browser** (set via `innerHTML` in an effect). | Fixed: rendered in the HTML, headings get stable ids for anchor links. |
| 17 | Low | No preview/staging protection. | Fixed: non-production Vercel/Netlify builds emit `noindex` on every page and a disallow-all robots.txt. |

## Checked and fine

- HTTPS on both domains; `<html lang>`; viewport meta; a single `<h1>` per page (verified by `npm run seo:check`); descriptive link text; images carry `alt`.
- No secrets in the client bundle: only `VITE_*` values (public by design) are exposed. `.env` files are not part of the delivered zip.
- No black-hat patterns (hidden text, keyword stuffing, cloaking): the prerendered HTML is the same content users see.

## Not verifiable from here

- Real Core Web Vitals (needs field data: Search Console → Core Web Vitals, or PageSpeed Insights on the deployed site). No Lighthouse score is claimed.
- Current indexing state, backlinks and rankings: these need Search Console access on your account.
