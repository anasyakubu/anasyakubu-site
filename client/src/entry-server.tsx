/**
 * Build-time renderer (not shipped to browsers). scripts/prerender.mjs loads the
 * SSR build of this file and calls render() for every public URL.
 */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import * as Lu from "react-icons/lu";
import { AppRoutes, Providers } from "./App";
import { registerIconSet, takeUsedExtraIcons } from "./components/ui/Icon";
import { setSnapshot, takeRequested, takeUsed } from "./content/snapshot";
import { takeCapturedMeta } from "./seo/useSeo";
import { headTags, headHtml, notFoundMeta, setAssetResolver } from "./seo/meta";
import { SEO, absoluteUrl, canonicalUrl } from "./seo/config";
import { assetUrl } from "./lib/api";
import { DEFAULT_THEME, deepMerge, themeCss, withFallbacks } from "./theme/ThemeContext";
import type { Theme } from "./lib/types";

export { DEFAULT_PAGES, DEFAULT_NAV } from "./content/defaultSite";
export { DEFAULT_POSTS, DEFAULT_PROJECTS, DEFAULT_SERVICES } from "./content/defaultData";
export { filterOffline } from "./content/collections";
export { SEO, absoluteUrl, canonicalUrl };
export { plain, clip } from "./seo/meta";

registerIconSet(Lu as unknown as Record<string, unknown>);
setAssetResolver(assetUrl);

export const resolveTheme = (raw: unknown): Theme => withFallbacks(deepMerge(DEFAULT_THEME, raw || {}));

export interface RenderResult {
  html: string;              // markup for #root
  head: string;              // <head> tags for the page
  data: Record<string, unknown>; // data to embed for hydration
  missing: string[];         // data keys the render asked for but didn't have
  found: boolean;            // false when the page rendered as "not found"
  meta: ReturnType<typeof takeCapturedMeta>;
  themeHead: string;         // theme CSS + font link
  htmlAttrs: string;
}

export function render(url: string, data: Record<string, unknown>, opts: { indexable: boolean }): RenderResult {
  setSnapshot(data);
  takeCapturedMeta(); takeUsedExtraIcons();
  const html = renderToString(<Providers><StaticRouter location={url}><AppRoutes /></StaticRouter></Providers>);
  const missing = takeRequested();
  const used = takeUsed();
  if (takeUsedExtraIcons()) used["icons:extra"] = true;
  const theme = resolveTheme(data.theme);
  const captured = takeCapturedMeta();
  const meta = captured || notFoundMeta(theme, url);
  const head = headHtml(headTags(meta, theme, { indexable: opts.indexable }));
  const css = themeCss(theme);
  const themeHead = `<style id="ay-palette">${css.palette}</style>\n    <link id="gf-theme" rel="stylesheet" href="${css.fontHref.replace(/&/g, "&amp;")}" />`;
  const htmlAttrs = ` lang="${SEO.language}" data-accent="${css.accent}" data-reveal="${css.reveal}" style="${Object.entries(css.vars).map(([k, v]) => `${k}:${v}`).join(";").replace(/"/g, "&quot;")}"`;
  return { html, head, data: used, missing, found: !!captured && !captured.noindex, meta, themeHead, htmlAttrs };
}
