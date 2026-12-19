# SEO deployment guide

Steps to put the SEO work live on Vercel (primary) and Netlify (mirror), and to register the site with Google and Bing.

## 1. Environment variables

### Client (Vercel project **and** Netlify site, production)

| Variable | Value | Notes |
|----------|-------|-------|
| `VITE_API_URL` | your API URL, e.g. `https://<api>.vercel.app/api/v1` | Already set. The build fetches content from it. |
| `VITE_SERVER_URL` | your API origin | Already set (for `/uploads/...` images). |
| `VITE_SITE_URL` | `https://anasyakubu.vercel.app` | The canonical domain. Use the **same value on Netlify**, so the mirror points at Vercel. If you add a custom domain later, change it here on both. |
| `VITE_SITE_MIRRORS` | `https://anasyakubu.netlify.app` | Informational. |
| `VITE_GOOGLE_SITE_VERIFICATION` | the `content` value from Search Console | Step 3. Leave empty until you have it. |
| `VITE_BING_SITE_VERIFICATION` | the `content` value from Bing | Step 4. Optional. |
| `VITE_TWITTER_HANDLE` | `@yourhandle` | Optional; only if you have an X account. |
| `VITE_AI_SEARCH` | `allow` | `block` hides the site from ChatGPT search / Perplexity / Claude search. |
| `VITE_AI_TRAINING` | `allow` or `block` | **Your choice.** `allow` keeps the previous behaviour. |

Vercel builds marked Preview (and Netlify deploy previews / branch deploys) are automatically `noindex`. Set `SEO_INDEXING=false` to force noindex on any build.

### API server (Vercel project for `server/`)

| Variable | Value |
|----------|-------|
| `SITE_URL` | `https://anasyakubu.vercel.app` |
| `SITE_REBUILD_HOOK_URLS` | Deploy hook URLs, comma-separated (step 2). Treat them as secrets: anyone with the URL can trigger a build. |

## 2. Deploy hooks (rebuild when you publish)

- **Vercel:** Project (client) → Settings → Git → Deploy Hooks → create one for the production branch → copy the URL.
- **Netlify:** Site configuration → Build & deploy → Build hooks → Add build hook → copy the URL.

Put both in `SITE_REBUILD_HOOK_URLS` on the API server and redeploy it. The admin sidebar then shows **Rebuild site**, and saving pages, posts, projects, services, menus or settings triggers a rebuild (at most one every 90 seconds).

## 3. Deploy

The project settings stay the same (root directory `client`, build command `npm run build`, output `dist`). `vercel.json` and `netlify.toml` carry the new routing. Deploy both.

Check after deploying (replace the domain for Netlify):

```powershell
curl.exe -sI https://anasyakubu.vercel.app/this-does-not-exist
```
Expect `HTTP/1.1 404`.

```powershell
curl.exe -sI https://anasyakubu.vercel.app/blog/express-on-vercel
```
Expect `308` with `location: /writing/express-on-vercel`.

```powershell
curl.exe -s https://anasyakubu.vercel.app/about | Select-String "canonical|og:title"
```
Expect the About page's own canonical and title in the raw HTML.

```powershell
curl.exe -s https://anasyakubu.vercel.app/robots.txt
```

Also check on Netlify that `/work` and `/writing` (pages that also have sub-folders) load the list page, not a 404.

Link previews: paste a page URL into https://www.opengraph.xyz or LinkedIn's Post Inspector (https://www.linkedin.com/post-inspector/) to see the card and refresh caches.

## 4. Google Search Console

On a `*.vercel.app` address you can't add DNS records, so use a **URL-prefix property** with the HTML tag method:

1. https://search.google.com/search-console → Add property → URL prefix → `https://anasyakubu.vercel.app/`.
2. Choose **HTML tag**, copy only the `content="…"` value.
3. Set it as `VITE_GOOGLE_SITE_VERIFICATION` in Vercel, redeploy, then click **Verify**.
4. Sitemaps → submit `sitemap.xml`.
5. URL inspection → test `/`, `/about`, a project and a post → Request indexing for the important ones.

Don't add or submit the Netlify domain as a separate property for indexing; it canonicalises to Vercel.

## 5. Bing Webmaster Tools

1. https://www.bing.com/webmasters → **Import from Google Search Console** (fastest), or add the site and use the meta tag option with `VITE_BING_SITE_VERIFICATION`.
2. Submit `https://anasyakubu.vercel.app/sitemap.xml`.

Bing's index also feeds ChatGPT search and other AI answer engines.

## 6. If you move to a custom domain later

1. Add the domain in Vercel and make it the primary domain (Vercel then 308-redirects `anasyakubu.vercel.app` to it).
2. Change `VITE_SITE_URL` (client, both hosts) and `SITE_URL` (server), add the domain to `CLIENT_URL` on the server, and redeploy.
3. Add a **Domain property** in Search Console (DNS verification) and submit the new sitemap; use Change of Address from the old property.
