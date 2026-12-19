import { useEffect } from "react";
import { useTheme } from "../theme/ThemeContext";
import { assetUrl } from "../lib/api";
import { applyHead, headTags, setAssetResolver, type PageMeta } from "./meta";

setAssetResolver(assetUrl);

/** Indexing is off for preview/staging builds (set at build time by the prerender). */
const indexable = () => typeof window === "undefined" || (window as Window & { __AY_INDEX__?: boolean }).__AY_INDEX__ !== false;

/* During prerendering the page's metadata is captured here instead of touching the DOM. */
let captured: PageMeta | null = null;
export const takeCapturedMeta = () => { const m = captured; captured = null; return m; };

/**
 * Set the page's title, description, canonical URL, social tags and structured data.
 * Pass null while the page's content is still loading.
 */
export function useSeo(meta: PageMeta | null) {
  const { theme } = useTheme();
  if (typeof window === "undefined" && meta) captured = meta;
  const key = meta ? JSON.stringify(meta) : "";
  useEffect(() => {
    if (!meta) return;
    applyHead(headTags(meta, theme, { indexable: indexable() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, theme]);
}
