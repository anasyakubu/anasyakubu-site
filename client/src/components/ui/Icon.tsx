import * as Lu from "react-icons/lu";
import type { CSSProperties } from "react";

type IconCmp = (p: { size?: number | string; className?: string; strokeWidth?: number | string; style?: CSSProperties; "aria-hidden"?: boolean }) => React.ReactElement;
const icons = Lu as unknown as Record<string, IconCmp>;

/**
 * Render any Lucide icon by its kebab-case name ("bed-double", "concierge-bell").
 * Names match lucide.dev, so editors can browse icons there. Unknown names fall back to a circle.
 */
export function Icon({ name, size = 20, className, strokeWidth = 1.6, style }: { name?: string; size?: number | string; className?: string; strokeWidth?: number; style?: CSSProperties }) {
  const pascal = String(name || "").trim().split(/[-_\s]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join("");
  const Cmp = icons[`Lu${pascal}`] || icons.LuCircle;
  return <Cmp size={size} className={className} strokeWidth={strokeWidth} style={style} aria-hidden />;
}
