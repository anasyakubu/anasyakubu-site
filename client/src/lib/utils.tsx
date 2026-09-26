import { Fragment, type ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>) { return parts.filter(Boolean).join(" "); }

/** Split a string on "\n" and render <br/> between lines (used for multi-line headlines). */
export function lines(text: string, brClass?: string): ReactNode {
  const parts = String(text ?? "").split(/\n/);
  return parts.map((p, i) => (
    <Fragment key={i}>{p}{i < parts.length - 1 && <br className={brClass} />}</Fragment>
  ));
}

/** "+234 (0) 803 377 3923" → "tel:+2348033773923" (drops the trunk 0 after the country code). */
export function telHref(phone: string) {
  const s = String(phone || "").replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
  return s ? `tel:${s}` : "";
}

export function youtubeId(url: string) {
  const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(url || "");
  return m ? m[1] : "";
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "Weddings & Events!" → "weddings-events" (matches the server's slug rules). */
export function slugify(s: string) {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** Public URL of a page. */
export const pagePath = (p: { slug: string; isHome?: boolean }) => (p.isHome ? "/" : `/${p.slug}`);
