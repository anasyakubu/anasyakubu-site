import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, assetUrl } from "../lib/api";
import { googleFontsHref } from "../lib/fonts";
import type { Theme } from "../lib/types";
import { DEFAULT_THEME } from "./defaults";

export { DEFAULT_THEME };
export const PREVIEW_THEME_KEY = "ay_preview_theme";

const ThemeContext = createContext<{ theme: Theme; loaded: boolean; reload: () => void; preview: (t: Theme) => void }>({
  theme: DEFAULT_THEME, loaded: false, reload: () => { }, preview: () => { },
});

/** Hex → "r g b" so CSS can do rgb(var(--x-rgb) / .5). */
function rgb(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "0 0 0";
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/**
 * Push theme values into CSS variables (read by tailwind.config.js), so the
 * website and the admin panel restyle instantly without a rebuild.
 */
const mix = (a: string, b: string, t: number) => { const pa = rgb(a).split(" ").map(Number), pb = rgb(b).split(" ").map(Number); return pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(" "); };

export function applyThemeToDocument(theme: Theme) {
  const root = document.documentElement;
  const c = { ...DEFAULT_THEME.colors, ...(theme.colors || {}) };
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set("--dl-primary", rgb(c.primary)); set("--dl-primary-dark", mix(c.primary, "#000000", 0.25));
  set("--dl-sun", rgb(c.sun)); set("--dl-rose", rgb(c.rose)); set("--dl-wine", rgb(c.wine));
  // Paper colours need separate light and dark values, so they go in a small stylesheet rather than inline.
  let style = document.getElementById("ay-palette") as HTMLStyleElement | null;
  if (!style) { style = document.createElement("style"); style.id = "ay-palette"; document.head.appendChild(style); }
  style.textContent = `:root{--paper:${rgb(c.paper)};--surface:${mix(c.paper, "#FFFFFF", 0.82)};--sunken:${mix(c.paper, "#000000", 0.045)};--white:${mix(c.paper, "#FFFFFF", 0.82)};--on-ink:${rgb(c.paper)};--dl-primary-soft:${mix(c.primary, "#FFFFFF", 0.85)};--accent:${rgb(c.primary)}}`
    + `.dark{--paper:${rgb(c.night)};--surface:${mix(c.night, "#FFFFFF", 0.06)};--sunken:${mix(c.night, "#FFFFFF", 0.1)};--white:${mix(c.night, "#FFFFFF", 0.06)};--on-ink:${rgb(c.night)};--dl-primary-soft:${mix(c.primary, "#000000", 0.55)};--accent:${mix(c.primary, "#FFFFFF", 0.55)}}`;

  const f = { ...DEFAULT_THEME.fonts, ...(theme.fonts || {}) };
  set("--dl-font-heading", `"${f.heading}"`); set("--dl-font-body", `"${f.body}"`); set("--dl-font-mono", `"${f.mono}"`);
  const ty = { ...DEFAULT_THEME.typography, ...(theme.typography || {}) };
  set("--dl-base", `${Math.min(19, Math.max(14, Number(ty.baseSize) || 16))}px`);
  set("--dl-heading-weight", String(ty.headingWeight || "750"));
  set("--dl-radius", `${Math.min(28, Math.max(0, Number(ty.radius ?? 14)))}px`);
  root.dataset.accent = ty.italicAccent === false ? "plain" : "marker";
  root.dataset.reveal = theme.motion?.reveal === false ? "off" : "on";

  let link = document.getElementById("gf-theme") as HTMLLinkElement | null;
  if (!link) { link = document.createElement("link"); link.id = "gf-theme"; link.rel = "stylesheet"; document.head.appendChild(link); }
  const href = googleFontsHref(f.heading, f.body, f.mono);
  if (link.getAttribute("href") !== href) link.setAttribute("href", href);

  if (theme.favicon) {
    let fav = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!fav) { fav = document.createElement("link"); fav.rel = "icon"; document.head.appendChild(fav); }
    fav.href = assetUrl(theme.favicon);
  }
  if (theme.seo?.metaDescription) {
    let m = document.querySelector<HTMLMetaElement>("meta[name='description']");
    if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
    m.content = theme.seo.metaDescription;
  }
}

/** Recursively merges `over` onto `base`; arrays are replaced wholesale. Empty strings for images fall back to the built-in logo. */
export function deepMerge<T extends object>(base: T, over: unknown): T {
  if (!over || typeof over !== "object") return base;
  if (Array.isArray(base)) return (Array.isArray(over) ? [...over] : base) as unknown as T;
  const out: any = { ...base };
  for (const k of Object.keys(over as Record<string, unknown>)) {
    const v = (over as Record<string, unknown>)[k];
    const baseVal = (base as Record<string, unknown>)[k];
    if (v === undefined || v === null) continue;
    out[k] = v && typeof v === "object" && !Array.isArray(v) && baseVal && typeof baseVal === "object"
      ? deepMerge(baseVal as object, v)
      : v;
  }
  return out;
}

/**
 * Settings saved before the 2026 redesign still hold the old design's defaults (cream paper,
 * Bricolage/Instrument/JetBrains, weight 750, radius 14). Values nobody changed are upgraded to
 * the new defaults; anything that was customised in Admin → Design & Settings is kept.
 */
const LEGACY: { colors: Record<string, string>; fonts: Record<string, string>; typography: Record<string, unknown> } = {
  colors: { paper: "#F6F2EA", night: "#121110" },
  fonts: { heading: "Bricolage Grotesque", body: "Instrument Sans", mono: "JetBrains Mono" },
  typography: { headingWeight: "750", radius: 14 },
};
export function upgradeLegacy(t: Theme): Theme {
  const same = (a: unknown, b: unknown) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();
  const colors = { ...t.colors }, fonts = { ...t.fonts }, typography = { ...t.typography };
  for (const [k, v] of Object.entries(LEGACY.colors)) if (same(colors[k as keyof typeof colors], v)) (colors as Record<string, string>)[k] = (DEFAULT_THEME.colors as Record<string, string>)[k];
  for (const [k, v] of Object.entries(LEGACY.fonts)) if (same(fonts[k as keyof typeof fonts], v)) (fonts as Record<string, string>)[k] = (DEFAULT_THEME.fonts as Record<string, string>)[k];
  for (const [k, v] of Object.entries(LEGACY.typography)) if (same(typography[k as keyof typeof typography], v)) (typography as Record<string, unknown>)[k] = (DEFAULT_THEME.typography as Record<string, unknown>)[k];
  return { ...t, colors, fonts, typography };
}

export function withFallbacks(t: Theme): Theme {
  t = upgradeLegacy(t);
  return { ...t, mark: t.mark || DEFAULT_THEME.mark, favicon: t.favicon || DEFAULT_THEME.favicon, portrait: t.portrait || DEFAULT_THEME.portrait };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [loaded, setLoaded] = useState(false);

  const reload = () => {
    api.get<Theme>("/theme").then((res) => {
      let t = deepMerge(DEFAULT_THEME, res.data);
      if (new URLSearchParams(window.location.search).get("preview") === "1") {
        try { const raw = localStorage.getItem(PREVIEW_THEME_KEY); if (raw) t = deepMerge(DEFAULT_THEME, JSON.parse(raw)); } catch { /* ignore */ }
      }
      t = withFallbacks(t);
      setTheme(t);
      applyThemeToDocument(t);
    }).catch(() => applyThemeToDocument(DEFAULT_THEME)).finally(() => setLoaded(true));
  };
  useEffect(() => { applyThemeToDocument(DEFAULT_THEME); reload(); }, []);

  const preview = (t: Theme) => { const m = withFallbacks(deepMerge(DEFAULT_THEME, t)); setTheme(m); applyThemeToDocument(m); };

  return <ThemeContext.Provider value={{ theme, loaded, reload, preview }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
