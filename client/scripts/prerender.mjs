/**
 * Prerender every public page to static HTML and generate the crawler files.
 *
 *   npm run build   (runs this after the client and SSR builds)
 *
 * For each public URL it renders the real React app (src/entry-server.tsx) with
 * content fetched from the API at build time, and writes dist/<path>.html with
 * the page's title, description, canonical URL, Open Graph/X tags and JSON-LD
 * already in the HTML. Browsers then hydrate that HTML. It also writes
 * sitemap.xml, robots.txt, llms.txt, llms-full.txt, app.html (admin shell) and
 * 404.html. If the API can't be reached, the site's built-in content is used.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const env = { ...loadEnv("production", root, ""), ...process.env };
const API = (env.VITE_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

process.env.NODE_ENV = "production";
const ssr = await import(pathToFileURL(join(root, "dist-ssr", "entry-server.js")).href);
const { SEO, render, resolveTheme, plain } = ssr;

/* ------------------------------------------------------------ indexing --- */
// Preview and branch deploys must never be indexed. Vercel sets VERCEL_ENV, Netlify sets CONTEXT.
const previewDeploy = (env.VERCEL_ENV && env.VERCEL_ENV !== "production") || (env.CONTEXT && env.CONTEXT !== "production");
const indexable = env.SEO_INDEXING === "false" ? false : env.SEO_INDEXING === "true" ? true : !previewDeploy;

/* ---------------------------------------------------------------- data --- */
let apiOnline = true;
const cache = new Map();
async function get(path) {
  if (!apiOnline) return { offline: true };
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch(API + path, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": "site-prerender" } });
    clearTimeout(t);
    if (r.status === 404) return { status: 404 };
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { status: 200, body: await r.json() };
  } catch (e) {
    apiOnline = false;
    console.warn(`  ! API not reachable at ${API} (${e.message}). Using the built-in content.`);
    return { offline: true };
  }
}

const listFallback = { services: ssr.DEFAULT_SERVICES, projects: ssr.DEFAULT_PROJECTS };
async function fetchKey(key) {
  if (cache.has(key)) return cache.get(key);
  const [kind, ...rest] = key.split(":"); const arg = rest.join(":");
  let value;
  if (kind === "theme") { const r = await get("/theme"); value = r.body || {}; }
  else if (kind === "nav") { const r = await get("/nav"); value = r.body || ssr.DEFAULT_NAV; }
  else if (kind === "page") {
    const r = await get(`/pages/${encodeURIComponent(arg)}`);
    value = r.status === 404 ? null : r.body || ssr.DEFAULT_PAGES.find((p) => (arg === "home" ? p.isHome : p.slug === arg)) || null;
  } else if (kind === "list") { const r = await get(`/${arg}`); value = Array.isArray(r.body) ? r.body : listFallback[arg] || []; }
  else if (kind === "entry") {
    const [k, slug] = arg.split("/");
    const r = await get(`/${k}/${encodeURIComponent(slug)}`);
    value = r.status === 404 ? null : r.body || (listFallback[k] || []).find((x) => x.slug === slug) || null;
  } else if (kind === "post") {
    const r = await get(`/posts/${encodeURIComponent(arg)}`);
    if (r.status === 404) value = null;
    else if (r.body) value = r.body;
    else { const post = ssr.DEFAULT_POSTS.find((p) => p.slug === arg); value = post ? { post, related: ssr.DEFAULT_POSTS.filter((p) => p.slug !== arg).slice(0, 3) } : null; }
  } else if (kind === "posts") {
    const q = JSON.parse(arg || "{}");
    const params = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "" && v !== "all").map(([k, v]) => [k, String(v)]));
    const r = await get(`/posts?${params}`);
    value = r.body || ssr.filterOffline(q);
  } else value = null;
  cache.set(key, value);
  return value;
}

/* -------------------------------------------------------------- routes --- */
async function discoverRoutes() {
  const routes = new Map(); // path -> { lastmod, image }
  const add = (path, lastmod, images = []) => routes.set(path, { lastmod, images });
  const pagesRes = await get("/pages");
  const pages = Array.isArray(pagesRes.body) ? pagesRes.body : ssr.DEFAULT_PAGES.filter((p) => p.isPublished);
  for (const p of pages) add(p.isHome ? "/" : `/${p.slug}`, p.updatedAt);
  for (const k of ["services", "projects"]) {
    for (const x of await fetchKey(`list:${k}`)) {
      if (x.isPublished === false) continue;
      add(`/${k === "projects" ? "work" : "services"}/${x.slug}`, x.updatedAt, k === "projects" ? [x.coverImage, ...(x.screens || []).map((s) => s.image), ...(x.gallery || []).map((g) => g.image)] : [x.image]);
    }
  }
  // Every published post, page by page.
  for (let page = 1, pagesTotal = 1; page <= pagesTotal && page <= 50; page++) {
    const r = await get(`/posts?limit=30&page=${page}`);
    const items = r.body?.items || (page === 1 ? ssr.DEFAULT_POSTS.filter((p) => p.status === "published") : []);
    pagesTotal = r.body?.pages || 1;
    for (const p of items) add(`/writing/${p.slug}`, p.updatedAt || p.publishedAt, [p.coverImage]);
  }
  return routes;
}

/* ------------------------------------------------------------- render --- */
async function renderRoute(url) {
  const data = { theme: await fetchKey("theme"), nav: await fetchKey("nav") };
  for (let pass = 0; pass < 6; pass++) {
    const out = render(url, data, { indexable });
    if (!out.missing.length) return out;
    for (const k of out.missing) data[k] = await fetchKey(k);
  }
  return render(url, data, { indexable });
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

// The Vite-built index.html is the template. Keep a pristine copy so the prerender can run again.
const pristine = join(root, "dist-ssr", "template.html");
const built = readFileSync(join(dist, "index.html"), "utf8");
if (built.includes("<!--seo:start-->")) writeFileSync(pristine, built);
const template = built.includes("<!--seo:start-->") ? built : existsSync(pristine) ? readFileSync(pristine, "utf8") : "";
if (!template.includes("<!--seo:start-->")) throw new Error("dist/index.html has no <!--seo:start--> marker. Run vite build first.");

const verification = [
  env.VITE_GOOGLE_SITE_VERIFICATION && `<meta name="google-site-verification" content="${esc(env.VITE_GOOGLE_SITE_VERIFICATION)}" />`,
  env.VITE_BING_SITE_VERIFICATION && `<meta name="msvalidate.01" content="${esc(env.VITE_BING_SITE_VERIFICATION)}" />`,
  env.VITE_YANDEX_VERIFICATION && `<meta name="yandex-verification" content="${esc(env.VITE_YANDEX_VERIFICATION)}" />`,
].filter(Boolean).join("\n    ");

function page(out, { embedData = true } = {}) {
  let h = template
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, out.head)
    .replace("<!--verification-->", verification)
    .replace(/<!--theme:start-->[\s\S]*?<!--theme:end-->/, out.themeHead)
    .replace("<html lang=\"en\">", `<html${out.htmlAttrs}>`)
    .replace("<!--app-html-->", out.html);
  const inline = embedData ? `<script>window.__AY_DATA__=${json(out.data)};window.__AY_INDEX__=${indexable}</script>` : `<script>window.__AY_INDEX__=${indexable}</script>`;
  return h.replace("<!--data-->", inline);
}

function write(path, html) {
  const file = path === "/" ? join(dist, "index.html") : join(dist, `${path.replace(/^\//, "")}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  return file;
}

/* ---------------------------------------------------------------- main --- */
console.log(`Prerendering for ${SEO.siteUrl} (${indexable ? "indexable" : "noindex: preview/staging"})`);
// The plain SPA shell, used for the admin and as the 404 fallback. Never indexed.
const shell = template.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, `<title>Anas Yakubu</title>\n    <meta name="robots" content="noindex, nofollow" />`)
  .replace("<!--verification-->", "").replace("<!--data-->", "").replace(/<!--theme:(start|end)-->/g, "").replace("<!--app-html-->", "");
writeFileSync(join(dist, "app.html"), shell);

const routes = await discoverRoutes();
const theme = resolveTheme(await fetchKey("theme"));
const inventory = [];
for (const [path, info] of routes) {
  const out = await renderRoute(path);
  if (!out.found) { console.warn(`  ! ${path} rendered as "not found" — skipped`); continue; }
  write(path, page(out));
  const m = out.meta;
  inventory.push({ path, title: m.title, description: m.description, canonical: SEO.siteUrl + (path === "/" ? "/" : path), image: m.image, schema: (m.jsonLd || []).map((o) => o["@type"]).join(", "), lastmod: info.lastmod, images: info.images.filter(Boolean) });
}
// 404 page: real markup for people without JavaScript, no embedded data so the app re-renders the actual URL.
const nf = await renderRoute("/__not-found__");
writeFileSync(join(dist, "404.html"), page(nf, { embedData: false }).replace(/\/__not-found__/g, ""));

/* ----------------------------------------------------- crawler files --- */
const abs = (p) => (/^https?:\/\//.test(p) ? p : SEO.siteUrl + (p.startsWith("/") ? "" : "/") + p);
const day = (d) => { const t = Date.parse(d || ""); return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10); };
const assetBase = (env.VITE_SERVER_URL || "").replace(/\/+$/, "");
const img = (p) => (p.startsWith("/uploads/") && assetBase ? assetBase + p : abs(p));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${inventory.map((r) => `  <url>
    <loc>${esc(r.canonical)}</loc>${day(r.lastmod) ? `\n    <lastmod>${day(r.lastmod)}</lastmod>` : ""}${r.images.map((i) => `\n    <image:image><image:loc>${esc(img(i))}</image:loc></image:image>`).join("")}
  </url>`).join("\n")}
</urlset>
`;
writeFileSync(join(dist, "sitemap.xml"), sitemap);

// robots.txt — names verified against each provider's documentation (see SEO-IMPLEMENTATION.md).
const AI_SEARCH = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"];
const AI_TRAINING = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent"];
const PRIVATE = ["/admin", "/app.html"];
const group = (agents, rules) => agents.map((a) => `User-agent: ${a}`).join("\n") + "\n" + rules.join("\n");
const allowRules = ["Allow: /", ...PRIVATE.map((p) => `Disallow: ${p}`)];
const robots = indexable ? [
  "# Robots policy for " + SEO.siteUrl,
  "# Generated by scripts/prerender.mjs from src/seo/config.ts. Edit the config, not this file.",
  "# robots.txt is a crawling request, not access control: the admin is protected by authentication.",
  "",
  group(["*"], allowRules),
  "",
  `# AI search and user-requested fetching: ${SEO.ai.search}`,
  group(AI_SEARCH, SEO.ai.search === "allow" ? allowRules : ["Disallow: /"]),
  "",
  `# AI model training: ${SEO.ai.training}. Google-Extended also covers grounding in Gemini apps (not Google Search).`,
  group(AI_TRAINING, SEO.ai.training === "allow" ? allowRules : ["Disallow: /"]),
  "",
  `Sitemap: ${SEO.siteUrl}/sitemap.xml`,
  "",
].join("\n") : [
  "# Preview / staging build: nothing here should be indexed.",
  "User-agent: *",
  "Disallow: /",
  "",
].join("\n");
writeFileSync(join(dist, "robots.txt"), robots);

/* --------------------------------------------------------- llms.txt --- */
const byPrefix = (p) => inventory.filter((r) => r.path.startsWith(p));
const mainPages = inventory.filter((r) => r.path.split("/").length === 2 && r.path !== "/");
const line = (r) => `- [${r.title.replace(/\s*\|\s*.*$/, "")}](${r.canonical}): ${r.description}`;
const profile = theme.profile || {};
const llms = `# ${theme.siteName}

> ${plain(theme.seo?.metaDescription || theme.tagline)}

This is the portfolio of ${theme.siteName} (${plain(theme.tagline).replace(/\s*·\s*/g, ", ").toLowerCase()}, based in ${profile.location || "Nigeria"}): case studies of software they have built, the services they offer, and articles on backend and cloud engineering. Contact: ${theme.contactInfo?.email || SEO.siteUrl + "/contact"}.

## Main pages

${mainPages.map(line).join("\n")}

## Services

${byPrefix("/services/").map(line).join("\n") || "- See " + SEO.siteUrl + "/services"}

## Projects

${byPrefix("/work/").map(line).join("\n") || "- See " + SEO.siteUrl + "/work"}

## Writing

${byPrefix("/writing/").map(line).join("\n") || "- See " + SEO.siteUrl + "/writing"}

## Optional

- [Full text of this site](${SEO.siteUrl}/llms-full.txt): services, projects and articles as plain text
- [Sitemap](${SEO.siteUrl}/sitemap.xml)
${Object.entries(theme.socialLinks || {}).filter(([, u]) => /^https?:/.test(u)).map(([k, u]) => `- [${k[0].toUpperCase() + k.slice(1)}](${u})`).join("\n")}
`;
writeFileSync(join(dist, "llms.txt"), llms);

// llms-full.txt: the readable text of services, projects and posts.
const services = (await fetchKey("list:services")).filter((x) => x.isPublished !== false);
const projects = (await fetchKey("list:projects")).filter((x) => x.isPublished !== false);
const posts = [];
for (const r of byPrefix("/writing/")) { const d = await fetchKey(`post:${r.path.split("/")[2]}`); if (d?.post) posts.push(d.post); }
const block = (title, url, parts) => `## ${title}\n\nURL: ${url}\n\n${parts.filter(Boolean).join("\n\n")}\n`;
const llmsFull = `# ${theme.siteName} — full text

> ${plain(theme.seo?.metaDescription || theme.tagline)}

Source: ${SEO.siteUrl}/ · Generated ${new Date().toISOString().slice(0, 10)} from the published content of this site.

# Services

${services.map((s) => block(s.title, `${SEO.siteUrl}/services/${s.slug}`, [plain(s.summary), plain(s.body), s.features?.length && "Includes: " + s.features.join(", ") + ".", s.deliverables?.length && "Deliverables: " + s.deliverables.join("; ") + ".", s.startingPrice && `Starting price: ${s.startingPrice}.`, s.duration && `Typical timeline: ${s.duration}.`])).join("\n")}
# Projects

${projects.map((p) => block(p.title, `${SEO.siteUrl}/work/${p.slug}`, [plain(p.summary), [p.client && `Context: ${p.client}`, p.industry && `Category: ${p.industry}`, p.role && `Role: ${p.role}`, p.year && `Year: ${p.year}`].filter(Boolean).join(". "), p.challenge && "Problem: " + plain(p.challenge), p.solution && "What was built: " + plain(p.solution), p.results && "Outcome: " + plain(p.results), p.stack?.length && "Stack: " + p.stack.join(", ") + ".", p.liveUrl && `Live: ${p.liveUrl}`, p.repoUrl && `Source: ${p.repoUrl}`])).join("\n")}
# Writing

${posts.map((p) => block(p.title, `${SEO.siteUrl}/writing/${p.slug}`, [day(p.publishedAt) && `Published ${day(p.publishedAt)}${p.authorName ? ` by ${p.authorName}` : ""}.`, plain(p.body)])).join("\n")}`;
writeFileSync(join(dist, "llms-full.txt"), llmsFull);

writeFileSync(join(root, "dist-ssr", "seo-routes.json"), JSON.stringify({ siteUrl: SEO.siteUrl, indexable, apiOnline, routes: inventory }, null, 2));
console.log(`Prerendered ${inventory.length} pages + 404 · sitemap.xml · robots.txt · llms.txt · llms-full.txt${apiOnline ? "" : " (built-in content: API offline)"}`);
if (!existsSync(join(dist, "og", "default.png"))) console.warn("  ! dist/og/default.png is missing — run npm run og:images");
