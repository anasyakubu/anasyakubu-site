/**
 * Generate the social sharing cards (public/og/*.png, 1200×630) and the icon set
 * (favicon.ico, icon-192/512, apple-touch-icon, mark-128) from the site's own artwork.
 *
 *   npm run og:images
 *
 * Uses a locally installed Chrome, Edge or Chromium in headless mode (set CHROME_PATH to
 * override). Run it on your machine after changing the cards below; the PNGs are committed,
 * so builds on Vercel/Netlify don't need a browser.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");
const tmp = join(tmpdir(), "ay-og");
mkdirSync(tmp, { recursive: true });
mkdirSync(join(pub, "og"), { recursive: true });

const browser = [process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => p && existsSync(p));
if (!browser) { console.error("No Chrome/Edge/Chromium found. Set CHROME_PATH."); process.exit(1); }

const asset = (p) => pathToFileURL(join(pub, p)).href;
const FONTS = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400..800&family=Funnel+Sans:wght@400..700&display=block" />`;

function shoot(name, html, w, h, out, transparent = false) {
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, html);
  const r = spawnSync(browser, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--allow-file-access-from-files",
    `--window-size=${w},${h}`, "--virtual-time-budget=6000", `--screenshot=${out}`,
    ...(transparent ? ["--default-background-color=00000000"] : []), pathToFileURL(file).href,
  ], { encoding: "utf8", timeout: 60000 });
  if (!existsSync(out)) throw new Error(`Screenshot failed for ${name}: ${r.stderr || r.error}`);
  console.log("  ✓", out.replace(root, "").replace(/\\/g, "/"));
}

/* ------------------------------------------------------- social cards --- */
// Copy matches the pages' own headings. Edit here, then run npm run og:images.
const CARDS = [
  { slug: "default", label: "Kano, Nigeria · Remote", title: "Anas Yakubu", accent: "Backend & cloud engineer.", text: "APIs, SaaS products, cloud infrastructure and AI-powered software." },
  { slug: "home", label: "Portfolio", title: "I build software that works", accent: "beyond the interface.", text: "Backend engineer, cloud engineer and software developer from Nigeria." },
  { slug: "about", label: "About", title: "Hi, I'm Anas —", accent: "I build systems, not just screens.", text: "Backend & cloud engineer and final-year IT student at Bayero University Kano." },
  { slug: "work", label: "Work", title: "Things I've", accent: "designed & built.", text: "SaaS products, payment and messaging infrastructure, AI developer tools and community software." },
  { slug: "services", label: "Services", title: "Backend, cloud", accent: "& everything in between.", text: "APIs, SaaS platforms, cloud engineering, integrations and AI features." },
  { slug: "writing", label: "Writing", title: "Notes from", accent: "the terminal.", text: "Backend patterns, cloud lessons and things learned the hard way." },
  { slug: "contact", label: "Contact", title: "Let's turn the idea into", accent: "a working system.", text: "Tell me about your product, API or integration." },
  { slug: "book", label: "Book a call", title: "Pick a time", accent: "that suits you.", text: "Intro chats, project consultations and architecture reviews." },
];

const card = (c) => `<!doctype html><html><head><meta charset="utf-8" />${FONTS}<style>
  *{margin:0;box-sizing:border-box} html,body{width:1200px;height:630px;overflow:hidden}
  body{background:#F1F1EF;font-family:"Funnel Sans",system-ui,sans-serif;color:#000;display:grid;grid-template-columns:1fr 430px;gap:0}
  .l{padding:64px 0 60px 72px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:14px;font:600 26px "Funnel Display";letter-spacing:-.02em}
  .brand img{width:52px;height:52px;border-radius:50%;background:#0F5B31}
  .pill{margin-top:auto;align-self:flex-start;display:flex;align-items:center;gap:10px;background:#fff;border-radius:99px;padding:9px 18px;font-size:20px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
  .pill i{width:9px;height:9px;border-radius:50%;background:#0F5B31}
  h1{margin-top:26px;font:560 ${c.slug === "default" ? 84 : 70}px/0.98 "Funnel Display";letter-spacing:-.045em;max-width:640px}
  h1 span{color:#8A8A87;display:block}
  p{margin-top:24px;font-size:23px;line-height:1.4;color:#5E5E5C;max-width:600px}
  .r{position:relative;margin:28px 28px 28px 0;border-radius:30px;background:#0F5B31;overflow:hidden}
  .r .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.16) 1.4px,transparent 1.6px);background-size:18px 18px}
  .r img{position:absolute;bottom:0;left:50%;width:128%;transform:translateX(-62%)}
  .url{position:absolute;left:24px;top:22px;color:#fff;font:500 18px "Funnel Sans";opacity:.85}
</style></head><body>
  <div class="l">
    <div class="brand"><img src="${asset("brand/mark.png")}" alt="" />Anas Yakubu</div>
    <div class="pill"><i></i>${c.label}</div>
    <h1>${c.title}<span>${c.accent}</span></h1>
    <p>${c.text}</p>
  </div>
  <div class="r"><div class="dots"></div><div class="url">anasyakubu.vercel.app</div><img src="${asset("brand/me.png")}" alt="" /></div>
</body></html>`;

console.log("Social cards");
for (const c of CARDS) shoot(`og-${c.slug}`, card(c), 1200, 630, join(pub, "og", `${c.slug}.png`));

/* -------------------------------------------------------------- icons --- */
const icon = (size) => `<!doctype html><html><head><style>*{margin:0}html,body{width:${size}px;height:${size}px;background:transparent;overflow:hidden}
  img{width:${size}px;height:${size}px;display:block;border-radius:50%}</style></head><body><img src="${asset("brand/mark.png")}" alt="" /></body></html>`;
// Maskable/Apple icons get a solid square background (iOS fills transparency with black).
const solid = (size) => `<!doctype html><html><head><style>*{margin:0}html,body{width:${size}px;height:${size}px;background:#0F5B31;overflow:hidden}
  img{width:${size}px;height:${size}px;display:block}</style></head><body><img src="${asset("brand/mark.png")}" alt="" /></body></html>`;

if (process.argv.includes("--cards-only")) process.exit(0);

console.log("Icons");
shoot("icon-192", icon(192), 192, 192, join(pub, "icon-192.png"), true);
shoot("icon-512", icon(512), 512, 512, join(pub, "icon-512.png"), true);
shoot("icon-maskable", solid(512), 512, 512, join(pub, "icon-maskable-512.png"));
shoot("apple", solid(180), 180, 180, join(pub, "apple-touch-icon.png"));
shoot("mark-128", icon(128), 128, 128, join(pub, "brand", "mark-128.png"), true);
const ico = [16, 32, 48].map((s) => { const out = join(tmp, `fav-${s}.png`); shoot(`fav-${s}`, icon(s), s, s, out, true); return { s, png: readFileSync(out) }; });

// favicon.ico with PNG-encoded entries (supported by every current browser).
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(ico.length, 4);
let offset = 6 + 16 * ico.length;
const dir = ico.map(({ s, png }) => { const e = Buffer.alloc(16); e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(png.length, 8); e.writeUInt32LE(offset, 12); offset += png.length; return e; });
writeFileSync(join(pub, "favicon.ico"), Buffer.concat([header, ...dir, ...ico.map((i) => i.png)]));
console.log("  ✓ /favicon.ico");
rmSync(tmp, { recursive: true, force: true });
