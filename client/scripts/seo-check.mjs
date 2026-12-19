/**
 * Validate the built site for SEO problems.   npm run build && npm run seo:check
 *
 * Reads dist/ and checks every prerendered page (title, description, canonical, robots,
 * Open Graph / X tags, JSON-LD, headings, internal links, images), the crawler files
 * (sitemap.xml, robots.txt, llms.txt) and the hosting rules in vercel.json, by serving
 * dist/ locally the way Vercel would and checking status codes and redirects.
 * Exits with code 1 if anything is wrong. Warnings don't fail the check.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
if (!existsSync(join(dist, "index.html"))) { console.error("dist/ not found. Run npm run build first."); process.exit(1); }

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

/* ------------------------------------------------------------ helpers --- */
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const decode = (s = "") => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'");
const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag); return m ? decode(m[1]) : undefined; };
const metas = (html) => [...html.matchAll(/<meta\s[^>]*>/gi)].map((m) => m[0]);
const meta = (html, key) => { const t = metas(html).find((m) => attr(m, "name") === key || attr(m, "property") === key); return t ? attr(t, "content") : undefined; };
const link = (html, rel) => { const t = [...html.matchAll(/<link\s[^>]*>/gi)].map((m) => m[0]).find((m) => attr(m, "rel") === rel); return t ? attr(t, "href") : undefined; };
const text = (s) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const pngSize = (file) => { const b = readFileSync(file); return b.toString("ascii", 1, 4) === "PNG" ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null; };

const robotsTxt = existsSync(join(dist, "robots.txt")) ? readFileSync(join(dist, "robots.txt"), "utf8") : "";
const previewBuild = /Disallow:\s*\/\s*$/m.test(robotsTxt.split(/\n\s*\n/).find((g) => /User-agent:\s*\*/i.test(g)) || "");
const sample = readFileSync(join(dist, "index.html"), "utf8");
const siteUrl = (link(sample, "canonical") || "").replace(/\/$/, "");
if (!/^https:\/\//.test(siteUrl)) err("index.html", `canonical must be an absolute https URL, got "${siteUrl}"`);

/* -------------------------------------------------------------- pages --- */
const SHELLS = new Set(["app.html", "404.html"]);
const files = walk(dist).filter((f) => f.endsWith(".html"));
const pages = files.filter((f) => !SHELLS.has(relative(dist, f)));
const routeOf = (f) => { const r = "/" + relative(dist, f).replace(/\\/g, "/").replace(/\.html$/, ""); return r === "/index" ? "/" : r; };
const routes = new Set(pages.map(routeOf));
const seenTitle = new Map(), seenDesc = new Map();

for (const f of pages) {
  const html = readFileSync(f, "utf8");
  const path = routeOf(f);
  const where = path;
  const title = text((/<title>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || "");
  const desc = meta(html, "description") || "";
  const canonical = link(html, "canonical");
  const robots = meta(html, "robots") || "";

  if (!title) err(where, "missing <title>");
  else { if (title.length > 70) warn(where, `title is ${title.length} characters (may be cut off): "${title}"`); seenTitle.set(title, [...(seenTitle.get(title) || []), path]); }
  if (!desc) err(where, "missing meta description");
  else { if (desc.length < 70) warn(where, `description is short (${desc.length} chars)`); if (desc.length > 165) warn(where, `description is ${desc.length} characters`); seenDesc.set(desc, [...(seenDesc.get(desc) || []), path]); }
  const expected = siteUrl + (path === "/" ? "/" : path);
  if (canonical !== expected) err(where, `canonical is "${canonical}", expected "${expected}"`);
  if (!previewBuild && /noindex/i.test(robots)) err(where, `public page is noindex ("${robots}")`);
  if (!/<html[^>]*\slang="[a-z]{2}/i.test(html)) err(where, "missing <html lang>");
  if (!/<meta name="viewport"/i.test(html)) err(where, "missing viewport meta");

  for (const k of ["og:title", "og:description", "og:url", "og:image", "og:type", "og:site_name", "twitter:card"]) if (!meta(html, k)) err(where, `missing ${k}`);
  if (meta(html, "og:url") && meta(html, "og:url") !== expected) err(where, `og:url "${meta(html, "og:url")}" doesn't match canonical`);
  const img = meta(html, "og:image") || "";
  if (img && !/^https?:\/\//.test(img)) err(where, `og:image must be absolute: ${img}`);
  if (img.startsWith(siteUrl)) {
    const local = join(dist, decodeURIComponent(img.slice(siteUrl.length)));
    if (!existsSync(local)) err(where, `og:image file not in the build: ${img.slice(siteUrl.length)}`);
    else if (local.endsWith(".png")) { const s = pngSize(local); if (s && (s.w < 600 || s.w / s.h < 1.7 || s.w / s.h > 2.1)) warn(where, `og:image is ${s.w}×${s.h}; 1200×630 is recommended`); }
  }
  if (!meta(html, "og:image:alt")) warn(where, "missing og:image:alt");

  // Structured data must parse and carry a context and type.
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (!ld.length) warn(where, "no JSON-LD structured data");
  for (const block of ld) {
    try { const o = JSON.parse(block); for (const x of [].concat(o["@graph"] || o)) if (!x["@type"]) err(where, "JSON-LD item without @type"); if (!o["@context"]) err(where, "JSON-LD without @context"); }
    catch (e) { err(where, `JSON-LD doesn't parse: ${e.message}`); }
  }

  // Body content: present without JavaScript, one h1, alt text, internal links resolve.
  const body = html.slice(html.indexOf('<div id="root">'));
  const h1 = (body.match(/<h1[\s>]/gi) || []).length;
  if (h1 !== 1) err(where, `${h1} <h1> elements (expected 1)`);
  if (text(body.replace(/<script[\s\S]*?<\/script>/gi, "")).length < 200) err(where, "almost no text in the prerendered HTML");
  for (const m of body.matchAll(/<img\s[^>]*>/gi)) if (attr(m[0], "alt") === undefined) warn(where, `image without alt: ${attr(m[0], "src")}`);
  for (const m of body.matchAll(/<a\s[^>]*href="(\/[^"#?]*)[^"]*"/gi)) {
    const href = m[1].replace(/\/$/, "") || "/";
    if (/^\/(admin|uploads|assets|og|covers|brand)\b|\.[a-z0-9]{2,5}$/i.test(href)) continue;
    if (!routes.has(href)) err(where, `internal link to ${href}, which isn't a page in this build`);
  }
  if (/https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)[:/]/.test(html.replace(/window\.__AY_DATA__=[\s\S]*?<\/script>/, ""))) err(where, "contains a localhost URL");
}
for (const [t, ps] of seenTitle) if (ps.length > 1) err("duplicates", `title "${t}" is used by ${ps.join(", ")}`);
for (const [d, ps] of seenDesc) if (ps.length > 1) warn("duplicates", `the same description is used by ${ps.join(", ")}`);

for (const shell of SHELLS) {
  const p = join(dist, shell);
  if (!existsSync(p)) { err(shell, "missing"); continue; }
  if (!/noindex/i.test(meta(readFileSync(p, "utf8"), "robots") || "")) err(shell, "must be noindex");
}

/* ---------------------------------------------------- crawler files --- */
const sitemap = existsSync(join(dist, "sitemap.xml")) ? readFileSync(join(dist, "sitemap.xml"), "utf8") : "";
if (!sitemap) err("sitemap.xml", "missing");
else {
  if (!sitemap.startsWith("<?xml") || !/<urlset[\s>]/.test(sitemap)) err("sitemap.xml", "not a valid urlset");
  if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(sitemap)) err("sitemap.xml", "unescaped & in XML");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
  const pageLocs = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
  for (const l of pageLocs) { const p = l.slice(siteUrl.length) || "/"; if (!l.startsWith(siteUrl)) err("sitemap.xml", `URL on another domain: ${l}`); else if (!routes.has(p === "/" ? "/" : p.replace(/\/$/, ""))) err("sitemap.xml", `lists ${l}, which isn't a page in this build`); }
  for (const r of routes) if (!pageLocs.includes(siteUrl + (r === "/" ? "/" : r))) err("sitemap.xml", `page ${r} is missing`);
  for (const m of sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) if (!/^\d{4}-\d{2}-\d{2}/.test(m[1]) || Date.parse(m[1]) > Date.now() + 864e5) err("sitemap.xml", `bad lastmod ${m[1]}`);
  if (locs.some((l) => /localhost/.test(l))) err("sitemap.xml", "contains localhost URLs");
}
if (!robotsTxt) err("robots.txt", "missing");
else {
  if (!previewBuild) {
    if (!robotsTxt.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) err("robots.txt", "no Sitemap line for the canonical domain");
    if (!/Disallow:\s*\/admin/.test(robotsTxt)) err("robots.txt", "doesn't disallow /admin");
  }
  for (const line of robotsTxt.split("\n")) if (line.trim() && !/^(#|User-agent:|Allow:|Disallow:|Sitemap:|Crawl-delay:)/i.test(line.trim())) err("robots.txt", `unrecognised line: ${line}`);
}
for (const f of ["llms.txt", "llms-full.txt"]) {
  const p = join(dist, f);
  if (!existsSync(p)) err(f, "missing");
  else if (!readFileSync(p, "utf8").startsWith("# ")) err(f, "should start with an H1 (# Site name)");
}
for (const f of ["favicon.ico", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"]) if (!existsSync(join(dist, f))) err(f, "missing");

/* ----------------------------------------- hosting rules (vercel.json) --- */
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
const toRe = (src) => new RegExp("^" + src.replace(/\(\.\*\)/g, "(.*)").replace(/:(\w+)\*/g, "(?<$1>.*)").replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$");
const fill = (dest, m) => dest.replace(/:(\w+)\*?/g, (_, k) => m.groups?.[k] ?? "");
const TYPES = { ".html": "text/html; charset=utf-8", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (vercel.trailingSlash === false && p.length > 1 && p.endsWith("/")) { res.writeHead(308, { Location: p.slice(0, -1) }); return res.end(); }
  for (const r of vercel.redirects || []) { const m = toRe(r.source).exec(p); if (m) { res.writeHead(r.permanent ? 308 : 307, { Location: fill(r.destination, m) }); return res.end(); } }
  if (vercel.cleanUrls && p.endsWith(".html")) { res.writeHead(308, { Location: p.replace(/(index)?\.html$/, "") || "/" }); return res.end(); }
  const file = (q) => { const f = join(dist, q); return existsSync(f) && statSync(f).isFile() ? f : null; };
  let hit = p === "/" ? file("index.html") : file(p) || (vercel.cleanUrls && file(p + ".html"));
  if (!hit) for (const r of vercel.rewrites || []) { const m = toRe(r.source).exec(p); if (m) { hit = file(fill(r.destination, m)); break; } }
  const headers = {};
  for (const h of vercel.headers || []) if (toRe(h.source).test(p)) for (const { key, value } of h.headers) headers[key] = value;
  if (!hit) { res.writeHead(404, { ...headers, "Content-Type": TYPES[".html"] }); return res.end(readFileSync(join(dist, "404.html"))); }
  res.writeHead(200, { "Content-Type": TYPES[extname(hit)] || "application/octet-stream", ...headers });
  res.end(readFileSync(hit));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const firstPost = [...routes].find((r) => r.startsWith("/writing/"));
const firstWork = [...routes].find((r) => r.startsWith("/work/"));
const CASES = [
  ["/", 200], ["/about", 200], ["/work", 200], ["/writing", 200], [firstPost, 200], [firstWork, 200],
  ["/about/", 308, "/about"], ["/about.html", 308, "/about"], ["/home", 308, "/"],
  firstPost && [firstPost.replace("/writing/", "/blog/"), 308, firstPost], firstPost && [firstPost.replace("/writing/", "/articles/"), 308, firstPost],
  ["/admin", 200, null, "noindex"], ["/admin/posts/123", 200, null, "noindex"],
  ["/this-page-does-not-exist", 404], ["/writing/not-a-real-post", 404],
  ["/sitemap.xml", 200, null, null, "xml"], ["/robots.txt", 200, null, null, "text/plain"], ["/llms.txt", 200, null, null, "text/plain"],
].filter((c) => c && c[0]);
for (const [path, status, location, robotsHeader, type] of CASES) {
  const r = await fetch(base + path, { redirect: "manual" });
  if (r.status !== status) err("hosting", `${path} returned ${r.status}, expected ${status}`);
  if (location && r.headers.get("location") !== location) err("hosting", `${path} redirects to ${r.headers.get("location")}, expected ${location}`);
  if (robotsHeader && !(r.headers.get("x-robots-tag") || "").includes(robotsHeader)) err("hosting", `${path} should send X-Robots-Tag: ${robotsHeader}`);
  if (type && !(r.headers.get("content-type") || "").includes(type)) err("hosting", `${path} content-type is ${r.headers.get("content-type")}`);
}
server.closeAllConnections?.();
await new Promise((r) => server.close(r));

/* ------------------------------------------------------------- report --- */
console.log(`SEO check: ${pages.length} pages on ${siteUrl}${previewBuild ? " (preview build: noindex)" : ""}`);
for (const w of warnings) console.log("  warn  " + w);
for (const e of errors) console.log("  FAIL  " + e);
console.log(errors.length ? `\n${errors.length} problem(s), ${warnings.length} warning(s).` : `\nAll checks passed${warnings.length ? ` with ${warnings.length} warning(s)` : ""}.`);
process.exitCode = errors.length ? 1 : 0;
