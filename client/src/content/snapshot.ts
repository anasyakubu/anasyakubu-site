/**
 * Prerendered data.
 *
 * At build time every public page is rendered to HTML (scripts/prerender.mjs).
 * The data that render used is embedded in the page as window.__AY_DATA__, so the
 * browser's first render matches the HTML exactly and nothing has to load before
 * the page is usable. Hooks still refetch in the background, so CMS edits made
 * after the build show up straight away.
 *
 * Keys: "theme", "nav", "page:<slug>", "list:<services|projects>",
 * "entry:<services|projects>/<slug>", "post:<slug>", "posts:<query json>".
 * A value of null means "the API answered 404".
 */

type Data = Record<string, unknown>;
declare global { interface Window { __AY_DATA__?: Data } }

const isBrowser = typeof window !== "undefined";
let data: Data = (isBrowser && window.__AY_DATA__) || {};
const requested = new Set<string>();
const used = new Set<string>();

/** Read a prerendered value. undefined = not available. */
export function snap<T>(key: string): T | null | undefined {
  if (key in data) { used.add(key); return data[key] as T | null; }
  if (!isBrowser) requested.add(key);
  return undefined;
}

/** True while the browser is taking over prerendered HTML. */
export const hydrating = () => isBrowser && !!window.__AY_DATA__;

/* ---- build-time helpers (used by entry-server) ---- */
export function setSnapshot(d: Data) { data = d; requested.clear(); used.clear(); }
export const takeRequested = () => [...requested];
export const takeUsed = () => Object.fromEntries([...used].map((k) => [k, data[k]]));
