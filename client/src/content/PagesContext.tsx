import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { Page } from "../lib/types";
import { DEFAULT_PAGES } from "./defaultSite";
import { snap } from "./snapshot";

export const PREVIEW_PAGE_KEY = "dl_preview_page";

type Entry = { page: Page | null; status: "loading" | "ready" | "missing" };
interface Ctx { get: (slug: string) => Entry; load: (slug: string) => void; offline: boolean; clear: () => void }
const PagesContext = createContext<Ctx>({ get: () => ({ page: null, status: "loading" }), load: () => {}, offline: false, clear: () => {} });

const fallback = (slug: string) => DEFAULT_PAGES.find((p) => (slug === "home" ? p.isHome : p.slug === slug)) || null;

/**
 * Loads pages from the API on demand and caches them. If the API can't be
 * reached at all, the built-in content is used so visitors never see a blank
 * site. (A page deleted in the admin stays deleted: fallback only applies when
 * the request itself fails, not when the API answers 404.)
 */
export function PagesProvider({ children }: { children: ReactNode }) {
  const [cache, setCache] = useState<Record<string, Entry>>({});
  const [offline, setOffline] = useState(false);
  const inflight = useRef(new Set<string>());

  const load = useCallback((slug: string) => {
    if (inflight.current.has(slug)) return;
    inflight.current.add(slug);
    api.get<Page>(`/pages/${encodeURIComponent(slug)}`)
      .then((r) => setCache((c) => ({ ...c, [slug]: { page: r.data, status: "ready" } })))
      .catch((e) => {
        if (e?.response?.status === 404) { setCache((c) => ({ ...c, [slug]: { page: null, status: "missing" } })); return; }
        setOffline(true);
        const fb = fallback(slug);
        setCache((c) => ({ ...c, [slug]: { page: fb, status: fb ? "ready" : "missing" } }));
      })
      .finally(() => inflight.current.delete(slug));
  }, []);

  const get = useCallback((slug: string): Entry => {
    // Admin "Preview" stores the unsaved draft and opens the page with ?preview=1.
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1") {
      try {
        const raw = localStorage.getItem(PREVIEW_PAGE_KEY);
        const draft = raw ? (JSON.parse(raw) as Page) : null;
        if (draft && (draft.slug === slug || (slug === "home" && draft.isHome))) return { page: draft, status: "ready" };
      } catch { /* ignore */ }
    }
    if (cache[slug]) return cache[slug];
    const pre = snap<Page>(`page:${slug}`);
    if (pre !== undefined) return { page: pre, status: pre ? "ready" : "missing" };
    return { page: null, status: "loading" };
  }, [cache]);

  const clear = useCallback(() => setCache({}), []);

  return <PagesContext.Provider value={{ get, load, offline, clear }}>{children}</PagesContext.Provider>;
}

export function usePage(slug: string) {
  const { get, load } = useContext(PagesContext);
  const entry = get(slug);
  useEffect(() => { if (entry.status === "loading") load(slug); }, [slug, entry.status, load]);
  return entry;
}

export const usePagesCtx = () => useContext(PagesContext);
