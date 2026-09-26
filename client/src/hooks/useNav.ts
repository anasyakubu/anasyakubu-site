import { createContext, useContext } from "react";
import type { NavData } from "../lib/types";

export const NavContext = createContext<{ nav: NavData | null; reload: () => void }>({ nav: null, reload: () => {} });
export const useNav = () => useContext(NavContext);
