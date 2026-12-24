/** Helpers for mobile app projects (kept apart from Phone.tsx so that file only exports components). */
import type { Project } from "./types";

export type Screen = { image: string; caption?: string };

export const isApp = (p: Pick<Project, "platform">) => p.platform === "mobile" || p.platform === "both";
export const appScreens = (p: Pick<Project, "screens">): Screen[] => (p.screens || []).filter((s) => s?.image);

/** "iOS & Android", "Web, iOS" … from the store links; falls back to "Mobile app". */
export function platformLabel(p: Pick<Project, "platform" | "appStoreUrl" | "playStoreUrl">) {
  if (!isApp(p)) return "";
  const os = [p.appStoreUrl && "iOS", p.playStoreUrl && "Android"].filter(Boolean) as string[];
  const mobile = os.length ? os.join(" & ") : "Mobile app";
  return p.platform === "both" ? `Web, ${mobile}` : mobile;
}
