/**
 * Poster-style cover templates, drawn on a <canvas>. Every template is designed on a
 * 1600×1000 board and scaled to the chosen size, so all sizes share one composition.
 * Colour roles: bg (background), card (main surface), accent (lines/shapes), text, and ink
 * (outlines + hard shadows, from the illustration).
 */
export interface CoverOptions {
  template: string;
  text: string;        // command / headline / API path — depends on the template
  subtext: string;     // small second line (badge, total, response…)
  label: string;       // top-left label, e.g. the project name
  index: string;       // top-right number, e.g. 01
  bg: string; card: string; accent: string; text2: string; ink: string;
  grain: boolean;
  seed: number;
  width: number; height: number;
}

export interface TemplateDef { key: string; name: string; hint: string; textLabel: string; subLabel?: string; defaults: Partial<CoverOptions> }

export const TEMPLATES: TemplateDef[] = [
  { key: "terminal", name: "Terminal", hint: "A command on a card with code lines", textLabel: "Command", defaults: { text: "$ npm run deploy" } },
  { key: "headline", name: "Headline", hint: "Big title — great for writing", textLabel: "Headline", subLabel: "Highlighted last words", defaults: { text: "Why slow work belongs on a queue", subtext: "on a queue" } },
  { key: "api", name: "API request", hint: "HTTP method + path with a response badge", textLabel: "Request", subLabel: "Response badge", defaults: { text: "POST /api/v1/invoices", subtext: "201 Created" } },
  { key: "code", name: "Code window", hint: "Dark editor window with a result badge", textLabel: "Badge line 1", subLabel: "Badge line 2", defaults: { text: "debt: low", subtext: "smells: 3" } },
  { key: "invoice", name: "Invoice", hint: "Stacked documents with a total", textLabel: "Total line", defaults: { text: "TOTAL  ₦ 480,000" } },
  { key: "envelope", name: "Messages", hint: "Envelope with signal rings", textLabel: "(not used)", defaults: {} },
  { key: "payment", name: "Payments", hint: "Cards and coins", textLabel: "(not used)", defaults: {} },
  { key: "servers", name: "Servers", hint: "A rack of servers / infrastructure", textLabel: "(not used)", defaults: {} },
  { key: "calendar", name: "Calendar", hint: "Deadlines with check marks", textLabel: "(not used)", defaults: {} },
  { key: "ballot", name: "Vote", hint: "Ballot box with a tick", textLabel: "(not used)", defaults: {} },
  { key: "frames", name: "Gallery", hint: "Photo frames", textLabel: "(not used)", defaults: {} },
  { key: "steps", name: "Steps", hint: "Rising steps — growth, progress", textLabel: "(not used)", defaults: {} },
  { key: "book", name: "Learning", hint: "Open book with a spark", textLabel: "(not used)", defaults: {} },
  { key: "dots", name: "Dots", hint: "Abstract circles — works for anything", textLabel: "(not used)", defaults: {} },
];

export const PALETTE: Record<string, string> = { ink: "#111010", paper: "#F7F3EC", green: "#0F5B31", sun: "#F2A91E", rose: "#E24A6E", wine: "#9C1F3D" };

/** One-click colour combinations (background, card, accent, text). */
export const PRESETS: { name: string; bg: string; card: string; accent: string; text2: string }[] = [
  { name: "Forest", bg: PALETTE.green, card: PALETTE.paper, accent: PALETTE.wine, text2: PALETTE.ink },
  { name: "Night", bg: PALETTE.ink, card: PALETTE.green, accent: PALETTE.paper, text2: PALETTE.sun },
  { name: "Mustard", bg: PALETTE.sun, card: PALETTE.paper, accent: PALETTE.green, text2: PALETTE.ink },
  { name: "Rose", bg: PALETTE.rose, card: PALETTE.sun, accent: PALETTE.ink, text2: PALETTE.ink },
  { name: "Wine", bg: PALETTE.wine, card: PALETTE.ink, accent: PALETTE.sun, text2: PALETTE.paper },
  { name: "Paper", bg: PALETTE.paper, card: PALETTE.green, accent: PALETTE.sun, text2: PALETTE.paper },
];

export const SIZES: { key: string; name: string; w: number; h: number }[] = [
  { key: "cover", name: "Cover 16:10 — projects & posts", w: 1600, h: 1000 },
  { key: "social", name: "Social share 1200×630", w: 1200, h: 630 },
  { key: "square", name: "Square 1080×1080", w: 1080, h: 1080 },
  { key: "wide", name: "Wide banner 1920×800", w: 1920, h: 800 },
];

/* ------------------------------------------------------------------ helpers */
type Ctx = CanvasRenderingContext2D;
export const MONO = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
export const HEAD = '"Bricolage Grotesque", "Space Grotesk", ui-sans-serif, system-ui, sans-serif';

/** Deterministic random numbers, so the same seed always draws the same cover. */
function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }; }

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, lw = 6) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}
function card(c: Ctx, o: CoverOptions, x: number, y: number, w: number, h: number, fill: string, r = 28, shadow = 18, outline = true) {
  if (shadow) rr(c, x + shadow, y + shadow, w, h, r, o.ink);
  rr(c, x, y, w, h, r, fill, outline ? o.ink : undefined, 7);
}
function circle(c: Ctx, x: number, y: number, r: number, fill?: string, stroke?: string, lw = 6) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}
function bars(c: Ctx, rand: () => number, x: number, y: number, maxW: number, n: number, gap: number, fill: string, th = 16, indent = false) {
  for (let i = 0; i < n; i++) {
    const w = maxW * (0.4 + rand() * 0.55); const dx = indent ? [0, 44, 44, 88, 44, 0, 44][i % 7] : 0;
    rr(c, x + dx, y + i * gap, w - dx, th, th / 2, fill);
  }
}
function text(c: Ctx, t: string, x: number, y: number, size: number, color: string, font = MONO, weight = 700, maxW?: number) {
  c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textBaseline = "alphabetic";
  let s = t;
  if (maxW) while (s.length > 1 && c.measureText(s).width > maxW) s = s.slice(0, -2) + "…";
  c.fillText(s, x, y);
}
function tick(c: Ctx, x: number, y: number, s: number, color: string, lw: number) {
  c.beginPath(); c.moveTo(x, y + s * 0.55); c.lineTo(x + s * 0.38, y + s * 0.92); c.lineTo(x + s, y); c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = color; c.stroke();
}
function wrap(c: Ctx, t: string, maxW: number) {
  const words = t.split(/\s+/).filter(Boolean); const out: string[] = []; let line = "";
  for (const w of words) { const test = line ? `${line} ${w}` : w; if (c.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; }
  if (line) out.push(line); return out;
}

/* ---------------------------------------------------------------- templates */
const DRAW: Record<string, (c: Ctx, o: CoverOptions, rand: () => number) => void> = {
  terminal(c, o, rand) {
    card(c, o, 360, 230, 880, 560, o.card);
    text(c, o.text || "$ npm run deploy", 420, 322, 38, o.text2, MONO, 700, 760);
    bars(c, rand, 420, 400, 560, 5, 64, o.accent);
  },
  api(c, o, rand) {
    card(c, o, 330, 220, 940, 560, o.card);
    const [method, ...rest] = (o.text || "POST /api/v1/invoices").split(" ");
    c.font = `700 40px ${MONO}`; const mw = c.measureText(method).width;
    rr(c, 390, 270, mw + 36, 62, 31, o.accent, o.ink, 5); text(c, method, 408, 314, 40, o.card);
    text(c, rest.join(" "), 390 + mw + 60, 314, 40, o.text2, MONO, 700, 800 - mw);
    bars(c, rand, 390, 400, 620, 4, 62, o.text2, 14, true);
    if (o.subtext) { c.font = `700 32px ${MONO}`; const w = c.measureText(o.subtext).width + 64; card(c, o, 1270 - w + 40, 700, w, 90, PALETTE.sun, 45, 10); text(c, o.subtext, 1270 - w + 72, 757, 32, PALETTE.ink); }
  },
  code(c, o, rand) {
    card(c, o, 330, 200, 940, 620, "#151413");
    ["#E24A6E", "#F2A91E", "#3FA66A"].forEach((col, i) => circle(c, 390 + i * 36, 250, 11, col));
    const cols = [o.accent, PALETTE.paper, PALETTE.rose, PALETTE.paper, PALETTE.green, PALETTE.paper, o.accent];
    for (let i = 0; i < 7; i++) { const w = 220 + rand() * 420; rr(c, 400 + [0, 40, 40, 80, 40, 0, 40][i], 310 + i * 64, w, 22, 11, cols[i]); }
    card(c, o, 1000, 590, 360, 200, o.card, 24, 14);
    text(c, o.text || "debt: low", 1034, 668, 34, o.text2, MONO, 700, 300); text(c, o.subtext || "smells: 3", 1034, 722, 34, o.text2, MONO, 700, 300);
  },
  invoice(c, o, rand) {
    card(c, o, 470, 250, 560, 600, PALETTE.paper); card(c, o, 620, 190, 560, 600, o.card);
    rr(c, 680, 260, 180, 40, 4, o.accent); bars(c, rand, 680, 360, 420, 6, 36, o.text2, 10);
    rr(c, 680, 640, 430, 80, 16, o.ink); text(c, o.text || "TOTAL  ₦ 480,000", 712, 693, 30, PALETTE.sun, MONO, 700, 380);
  },
  envelope(c, o) {
    for (let i = 0; i < 5; i++) circle(c, 1080, 600, 150 + i * 85, undefined, i % 2 ? o.card : o.accent, 8);
    card(c, o, 300, 360, 560, 380, o.card);
    c.beginPath(); c.moveTo(300, 360); c.lineTo(580, 580); c.lineTo(860, 360); c.lineWidth = 8; c.strokeStyle = o.ink; c.stroke();
  },
  payment(c, o) {
    card(c, o, 380, 330, 640, 400, o.ink); card(c, o, 560, 250, 640, 400, o.card);
    rr(c, 620, 320, 100, 70, 12, PALETTE.paper, o.ink, 5); rr(c, 620, 520, 420, 14, 7, o.text2); rr(c, 620, 570, 260, 14, 7, o.text2);
    for (let i = 0; i < 3; i++) circle(c, 1220 + i * 40, 600, 40, PALETTE.paper, o.ink, 6);
  },
  servers(c, o) {
    const fills = [o.accent, o.card, PALETTE.rose, PALETTE.paper];
    for (let i = 0; i < 4; i++) { rr(c, 520, 230 + i * 150, 560, 120, 18, fills[i], o.ink, 6); for (let j = 0; j < 3; j++) circle(c, 585 + j * 50, 290 + i * 150, 15, o.ink); rr(c, 820, 282 + i * 150, 200, 14, 7, o.ink); }
  },
  calendar(c, o, rand) {
    card(c, o, 430, 220, 740, 620, PALETTE.paper); rr(c, 436, 226, 728, 104, 22, o.accent);
    const done = new Set(Array.from({ length: 5 }, () => Math.floor(rand() * 24)));
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      const x = 470 + k * 112, y = 370 + r * 112, i = r * 6 + k;
      rr(c, x, y, 86, 86, 12, done.has(i) ? o.card : PALETTE.paper, o.ink, 5);
      if (done.has(i)) tick(c, x + 18, y + 24, 50, o.ink, 9);
    }
  },
  ballot(c, o) {
    card(c, o, 520, 480, 560, 360, o.card); rr(c, 640, 470, 320, 30, 10, o.ink);
    card(c, o, 620, 170, 360, 380, PALETTE.paper); tick(c, 700, 290, 200, o.accent, 24);
  },
  frames(c, o, rand) {
    const fills = [PALETTE.rose, o.accent, o.card];
    [[300, 300], [620, 220], [940, 320]].forEach(([x, y], i) => { card(c, o, x, y, 330, 420, PALETTE.paper); rr(c, x + 24, y + 24, 282, 276, 6, fills[i]); circle(c, x + 220, y + 100 + rand() * 20, 40, i === 2 ? PALETTE.rose : PALETTE.sun); });
  },
  steps(c, o) {
    const fills = [PALETTE.paper, o.card, o.accent, PALETTE.paper, o.card];
    for (let i = 0; i < 5; i++) card(c, o, 360 + i * 170, 720 - i * 110, 200, 110 + i * 110, fills[i], 14, 14);
    circle(c, 1280, 230, 60, o.ink);
  },
  book(c, o, rand) {
    card(c, o, 380, 330, 420, 460, o.accent); card(c, o, 800, 330, 420, 460, o.card);
    bars(c, rand, 440, 420, 300, 6, 50, PALETTE.paper, 14); bars(c, rand, 860, 420, 300, 6, 50, o.text2, 14);
    for (let a = 0; a < 8; a++) { const ang = (a * Math.PI) / 4; c.beginPath(); c.moveTo(800 + Math.cos(ang) * 60, 230 + Math.sin(ang) * 60); c.lineTo(800 + Math.cos(ang) * 110, 230 + Math.sin(ang) * 110); c.lineWidth = 14; c.lineCap = "round"; c.strokeStyle = PALETTE.rose; c.stroke(); }
  },
  dots(c, o, rand) {
    const fills = [o.card, o.accent, PALETTE.paper, o.ink, PALETTE.rose, o.card];
    for (let i = 0; i < 6; i++) { const y = 440 - (i % 2) * 90 + rand() * 40; circle(c, 330 + i * 190 + 16, y + 16, 82, o.ink); circle(c, 330 + i * 190, y, 82, fills[i], o.ink, 6); }
  },
  headline(c, o) {
    const title = (o.text || "Untitled").replace(/\s+/g, " ").trim();
    const hl = (o.subtext || "").trim().toLowerCase();
    const hlStart = hl ? title.toLowerCase().lastIndexOf(hl) : -1;   // highlight from here to the end of the match
    const hlEnd = hlStart >= 0 ? hlStart + hl.length : -1;
    const ink = readable(o.text2, o.bg);
    let size = 116; c.font = `800 ${size}px ${HEAD}`;
    let lines = wrap(c, title, 1240);
    while ((lines.length > 4 || lines.length * size * 1.06 > 640) && size > 56) { size -= 6; c.font = `800 ${size}px ${HEAD}`; lines = wrap(c, title, 1240); }
    const lh = size * 1.06; const top = 480 - (lines.length * lh) / 2 + size * 0.8;
    let offset = 0;
    lines.forEach((ln, i) => {
      const y = top + i * lh; let x = 180;
      for (const word of ln.split(" ")) {
        const start = title.indexOf(word, offset); offset = start + word.length;
        const w = c.measureText(word).width; const space = c.measureText(" ").width;
        if (hlStart >= 0 && start >= hlStart && start < hlEnd) { c.fillStyle = o.accent; c.fillRect(x - 8, y - size * 0.36, w + 16 + (start + word.length < hlEnd ? space : 0), size * 0.42); }
        c.fillStyle = ink; c.fillText(word, x, y);
        x += w + space;
      }
    });
    rr(c, 180, 830, 220, 14, 7, ink);
  },
};

/** Tiled film grain (noise, not a gradient), cached per seed. */
let grainTile: HTMLCanvasElement | null = null;
function grainPattern(c: Ctx) {
  if (!grainTile) {
    grainTile = document.createElement("canvas"); grainTile.width = grainTile.height = 240;
    const g = grainTile.getContext("2d")!; const img = g.createImageData(240, 240); const r = rng(7);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.floor(r() * 255); img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 30; }
    g.putImageData(img, 0, 0);
  }
  return c.createPattern(grainTile, "repeat")!;
}

/** Draws a full cover onto the canvas (resizing it to the chosen size). */
export function drawCover(canvas: HTMLCanvasElement, o: CoverOptions) {
  canvas.width = o.width; canvas.height = o.height;
  const c = canvas.getContext("2d")!;
  c.fillStyle = o.bg; c.fillRect(0, 0, o.width, o.height);
  // fit the 1600×1000 board inside the canvas, centred
  const s = Math.min(o.width / 1600, o.height / 1000);
  c.save(); c.translate((o.width - 1600 * s) / 2, (o.height - 1000 * s) / 2); c.scale(s, s);
  (DRAW[o.template] || DRAW.terminal)(c, o, rng(o.seed));
  c.restore();
  // corner label + number, placed on the real canvas edges
  const edge = Math.round(Math.min(o.width, o.height) * 0.06); const fs = Math.max(18, Math.round(o.height * 0.03));
  const labelColor = contrast(o.bg);
  if (o.label) text(c, o.label.toUpperCase(), edge, edge + fs, fs, labelColor, MONO, 700, o.width * 0.6);
  if (o.index) { c.font = `700 ${fs}px ${MONO}`; const w = c.measureText(o.index).width; text(c, o.index, o.width - edge - w, edge + fs, fs, labelColor); }
  if (o.grain) { c.globalCompositeOperation = "overlay"; c.fillStyle = grainPattern(c); c.fillRect(0, 0, o.width, o.height); c.globalCompositeOperation = "source-over"; }
}

/** Paper or ink, whichever reads better on the background. */
export function contrast(hex: string) {
  const m = hex.replace("#", ""); const n = parseInt(m.length === 3 ? m.split("").map((x) => x + x).join("") : m, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? PALETTE.ink : PALETTE.paper;
}

const lum = (hex: string) => { const m = hex.replace("#", ""); const n = parseInt(m.length === 3 ? m.split("").map((x) => x + x).join("") : m, 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** Keeps the chosen text colour unless it would be hard to read on the background. */
export function readable(fg: string, bg: string) { try { return Math.abs(lum(fg) - lum(bg)) < 0.35 ? contrast(bg) : fg; } catch { return fg; } }
