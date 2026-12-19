# SEO maintenance

## Every time you publish

- Fill in **Search & sharing** in the editor: the preview shows exactly what Google and link previews will show. Aim for a green meter on both lines.
- Add a cover image (it becomes the share image) and alt text for images.
- Rebuild the site (automatic with deploy hooks, or **Rebuild site** in the sidebar). New URLs aren't in the static HTML or the sitemap until then.
- Optional: Search Console → URL inspection → Request indexing for an important new page.

## Monthly

- Dashboard → **Search readiness**: fix anything listed.
- Search Console:
  - **Pages:** look for "Crawled – currently not indexed", "Duplicate without user-selected canonical" or 404s you didn't expect.
  - **Performance:** the queries you appear for. Rewrite titles/descriptions of pages with many impressions but few clicks.
  - **Core Web Vitals:** keep everything in "Good".
- Bing Webmaster Tools → Site scan for crawl errors.

## When changing code

- Run `npm run build` then `npm run seo:check` in `client/`; fix anything marked FAIL before deploying. It's suitable for CI (exit code 1 on failure).
- New page type or route: give it a `useSeo(...)` call with a builder from `src/seo/meta.ts`, and if it has its own URLs, add them to `discoverRoutes()` in `scripts/prerender.mjs`.
- New section type that loads data: read it with `snap(...)` / the hooks in `src/content/` so the prerender can fetch it.
- Don't read `window`, `document` or `localStorage` while rendering (only in effects): the pages are rendered in Node first. A mismatch shows up as a hydration error in the browser console.
- Changed the look or the copy on the social cards: edit `CARDS` in `scripts/og-images.mjs` and run `npm run og:images` (needs Chrome or Edge installed), then commit the PNGs.

## When renaming or removing content

- Changing a published slug breaks its old URL (404). If it had traffic, add a 301 in `vercel.json` `redirects` (and `netlify.toml`), e.g. `{ "source": "/work/old-slug", "destination": "/work/new-slug", "permanent": true }`.
- Unpublishing removes the page from the next build and the sitemap; the URL then returns 404, which is correct.

## Yearly / when things change

- **AI crawler names:** providers add and rename bots. Re-check the lists in `scripts/prerender.mjs` against their docs (links in `SEO-IMPLEMENTATION.md`). Google has announced a shared AI-training opt-out signal planned for 2027; review it when it ships.
- **Your AI training choice:** `VITE_AI_TRAINING=allow|block`.
- **Structured data:** test a few pages in https://search.google.com/test/rich-results and https://validator.schema.org.
- Keep profile facts current (role, location, links in Admin → Design & settings): they feed the Person schema and `llms.txt`.
