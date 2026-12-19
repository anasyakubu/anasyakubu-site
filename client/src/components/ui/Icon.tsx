import { useSyncExternalStore, type CSSProperties } from "react";
import type { IconType } from "react-icons";
import { CORE_ICONS } from "./iconsCore";

/*
 * Icons by Lucide name ("bed-double", "concierge-bell"), so editors can browse lucide.dev.
 * The icons the site itself uses are bundled (iconsCore.ts). The full Lucide set (~1,500 icons)
 * is only downloaded when a page uses a name outside that list, which keeps it out of the main bundle.
 */
let full: Record<string, IconType> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Make the full set available synchronously (used by the prerender). */
export function registerIconSet(set: Record<string, unknown>) { full = set as Record<string, IconType>; }
/** Load the full set; resolves when ready. */
export function loadIconSet(): Promise<void> {
  if (full) return Promise.resolve();
  if (!loading) loading = import("@lucide-all").then((m) => { full = ((m as { default?: unknown }).default ?? m) as Record<string, IconType>; listeners.forEach((l) => l()); });
  return loading;
}

/** Set while prerendering when a page uses an icon outside the bundled list. */
let usedExtra = false;
export const takeUsedExtraIcons = () => { const u = usedExtra; usedExtra = false; return u; };

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const pascal = (name: string) => "Lu" + name.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("");

export function Icon({ name, size = 20, className, strokeWidth = 1.6, style }: { name?: string; size?: number | string; className?: string; strokeWidth?: number; style?: CSSProperties }) {
  const key = String(name || "").trim().toLowerCase().replace(/[_\s]+/g, "-");
  const core = CORE_ICONS[key];
  const ready = useSyncExternalStore(subscribe, () => !!full, () => !!full);
  let Cmp: IconType | undefined = core;
  if (!Cmp && key) {
    if (typeof window === "undefined") usedExtra = true;
    if (ready && full) Cmp = full[pascal(key)] || CORE_ICONS.circle;
    else if (typeof window !== "undefined") void loadIconSet();
  }
  if (!Cmp && !key) Cmp = CORE_ICONS.circle;
  if (!Cmp) return <span aria-hidden className={className} style={{ display: "inline-block", width: size, height: size, ...style }} />;
  return <Cmp size={size} className={className} strokeWidth={strokeWidth} style={style} aria-hidden />;
}
