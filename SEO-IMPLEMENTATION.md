# SEO implementation

How search and social metadata work in this codebase, and where to change things.

## Build pipeline

`npm run build` (in `client/`) runs:

1. `tsc -b`: typecheck.
2. `vite build`: the browser app into `dist/`.
3. `vite build --ssr src/entry-server.tsx --outDir dist-ssr`: the same app as a Node module.
4. `node scripts/prerender.mjs`, which:
   - fetches published pages, projects, services and posts from the API (`VITE_API_URL`); if the API can't be reached it uses the built-in content in `src/content/` and says so in the log;
   - renders every public URL with React (`renderToString` + `StaticRouter`);
   - writes `dist/<path>.html` with that page's head tags, body HTML and the data it used (`window.__AY_DATA__`), so the browser hydrates without refetching or flashing;
   - writes `app.html` (admin shell, noindex), `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`.

Rendering is repeated until every piece of data a page asks for has been fetched (`missing` keys from `src/content/snapshot.ts`), so new section types don't need prerender changes.

Content saved in the CMS reaches the static pages on the next build. Set `SITE_REBUILD_HOOK_URLS` on the API server and saving content triggers a rebuild automatically (throttled to one per 90 s); the admin sidebar also has a **Rebuild site** button. Until a rebuild, a brand-new URL still works for visitors (the 404 page boots the app, which loads it from the API), but crawlers see a 404 for it.

## Where things live

| File | What it does |
|------|--------------|
| `client/src/seo/config.ts` | Site URL, mirrors, locale, default and per-page share images, verification codes, AI crawler policy. Reads `VITE_*` env vars. |
| `client/src/seo/meta.ts` | Builds a page's metadata: `pageMeta`, `projectMeta`, `serviceMeta`, `postMeta`, `notFoundMeta`. `headTags()` turns it into tags; `applyHead()` updates them on client-side navigation. |
| `client/src/seo/schema.ts` | Schema.org builders: `person`, `website`, `webPage`, `breadcrumbs`, `faq`, `project`, `service`, `article`. Entities share stable `@id`s (`/#person`, `/#website`, `<url>#webpage`). |
| `client/src/seo/useSeo.ts` | Hook used by pages. On the server it hands the meta to the prerender; in the browser it updates `<head>`. |
| `client/src/entry-server.tsx` | `render(url, data)` for the prerender. |
| `client/scripts/prerender.mjs` | The prerender and crawler files (above). |
| `client/scripts/seo-check.mjs` | `npm run seo:check` validation (below). |
| `client/scripts/og-images.mjs` | `npm run og:images`: regenerates `public/og/*.png` and the icons with a local Chrome/Edge. |
| `client/vercel.json`, `client/netlify.toml`, `client/public/.htaccess` | Clean URLs, 301s, admin rewrite, real 404s, headers. |
| `server/src/services/siteRebuild.ts` | Deploy-hook trigger. |
| `client/src/admin/components/SeoPreview.tsx` | Google and shared-link preview in the CMS editors. |

## Metadata rules

- **Title:** `<SEO title or page title> | <title suffix>`; the home page is `<site name> — <tagline>`. The suffix comes from Admin → Design & settings → SEO.
- **Description:** the item's SEO description, else its summary/excerpt (or the page hero text), else the site default; plain text, cut at a word boundary to 160 characters.
- **Canonical / og:url:** `VITE_SITE_URL` + path, no trailing slash (home is `/`). The same on every domain that serves the build.
- **Share image:** the item's SEO image, else its cover, else the page's card in `/og/`, else `/og/default.png`; always absolute, with width, height and alt.
- **Robots:** public pages `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`; 404 `noindex, follow`; admin `noindex, nofollow`. Preview builds are `noindex` everywhere.
- **Articles:** `article:published_time`, `modified_time`, `section`, `tag`; BlogPosting (or TechArticle for posts of type `article`) with author → `/#person`.
- **Structured data is truthful:** no ratings, reviews, prices or awards are invented. Services carry no price in structured data, and FAQPage only appears where the FAQ is visible on the page.

## Crawler policy (robots.txt)

Generated from `SEO.ai` in `config.ts`. Bot names were checked against each provider's own documentation:

| Group | User agents | Default | Controls |
|-------|-------------|---------|----------|
| Search engines | `*` (Googlebot, Bingbot, …) | allow, except `/admin`, `/app.html` | Normal search. Google's AI Overviews / AI Mode follow Googlebot, not Google-Extended. |
| AI search & user fetches | `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User` | allow (`VITE_AI_SEARCH`) | Being cited and linked in ChatGPT search, Claude and Perplexity answers. Some user-initiated fetchers may not honour robots.txt. |
| AI training | `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `meta-externalagent` | allow (`VITE_AI_TRAINING`) | Use of the content for model training. `Google-Extended` also covers grounding in Gemini apps. |

Training is allowed by default because the site had no robots.txt before (everything was allowed); set `VITE_AI_TRAINING=block` to opt out. Sources: developers.openai.com/api/docs/bots, support.claude.com/en/articles/8896518, docs.perplexity.ai/docs/resources/perplexity-crawlers, developers.google.com/crawling/docs/google-extended, developers.google.com/search/docs/fundamentals/gen-ai-controls.

`robots.txt` is a request, not access control: the admin is protected by its login.

## llms.txt

`/llms.txt` is a short Markdown map of the site (who, main pages, services, projects, posts with one-line descriptions) in the format proposed at llmstxt.org. `/llms-full.txt` holds the plain text of services, projects and posts. Both are rebuilt with the site. They are a convenience for AI tools; no search engine ranks on them.

## Performance

- Entry chunk ~300 KB + React vendor chunk ~256 KB (cached across deploys); admin, editor, drag-and-drop, highlight.js and the full icon set are separate lazy chunks.
- `/assets/*` is served `immutable` for a year (hashed file names).
- Pages arrive with content, so Largest Contentful Paint no longer waits for the API.

## Validation: `npm run seo:check`

Run after a build. It checks:

- **Every page:** title (present, ≤70, unique), description (present, length), canonical equals the expected URL, not noindex, `lang`, viewport, the full OG/X set, `og:url` = canonical, an absolute `og:image` that exists in the build with a sane size, JSON-LD parses and has `@context`/`@type`, exactly one `<h1>`, real text in the HTML, image alt text, every internal link points to a built page, no localhost URLs.
- **The crawler files:** `app.html` and `404.html` are noindex; the sitemap is valid XML, escaped, lists every page and nothing else, with sane `lastmod`; robots.txt has the Sitemap line and blocks `/admin`; `llms*.txt` and the icons exist.
- **Hosting:** it serves `dist/` with the `vercel.json` rules and checks status codes for pages, trailing slash and `.html` (308), old blog URLs and `/home` (308), `/admin` (200 + noindex header), unknown URLs (404), and the content types of `sitemap.xml`, `robots.txt` and `llms.txt`.

It exits with code 1 on any problem, so it can gate CI.

## The CMS

- Post, project and service editors and Page settings show a **Google** and **Shared link** preview built with the same title/description rules as the site, with length meters.
- The dashboard's **Search readiness** card lists published items without a search description.
- **Rebuild site** in the sidebar (when deploy hooks are configured).
