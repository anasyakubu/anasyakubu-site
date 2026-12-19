import { useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { NavData } from "../lib/types";
import { DEFAULT_NAV } from "../content/defaultSite";
import { NavContext } from "./useNav";
import { snap } from "../content/snapshot";

export function NavProvider({ children }: { children: ReactNode }) {
  const [nav, setNav] = useState<NavData | null>(() => snap<NavData>("nav") || null);
  const reload = () => { api.get<NavData>("/nav").then((r) => setNav(r.data)).catch(() => setNav(DEFAULT_NAV)); };
  useEffect(() => { reload(); }, []);
  return <NavContext.Provider value={{ nav, reload }}>{children}</NavContext.Provider>;
}
