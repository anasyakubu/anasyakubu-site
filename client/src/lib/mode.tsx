/**
 * Colour mode: "light" | "dark" | "system". The choice is kept in localStorage ("ay-theme");
 * "system" follows the device setting live. index.html applies it before first paint.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Mode = "light" | "dark" | "system";
const KEY = "ay-theme";
const mq = () => window.matchMedia("(prefers-color-scheme: dark)");
const read = (): Mode => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } };
const resolve = (m: Mode): "light" | "dark" => (m === "system" ? (mq().matches ? "dark" : "light") : m);
function apply(r: "light" | "dark") {
  document.documentElement.classList.toggle("dark", r === "dark");
  document.querySelector<HTMLMetaElement>("meta[name='theme-color']")?.setAttribute("content", r === "dark" ? "#121110" : "#F6F2EA");
}

const Ctx = createContext<{ mode: Mode; resolved: "light" | "dark"; setMode: (m: Mode) => void }>({ mode: "system", resolved: "light", setMode: () => {} });

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>(read);
  const [resolved, setResolved] = useState<"light" | "dark">(() => resolve(read()));
  useEffect(() => {
    const r = resolve(mode); setResolved(r); apply(r);
    if (mode !== "system") return;
    const m = mq(); const h = () => { const x = resolve("system"); setResolved(x); apply(x); };
    m.addEventListener("change", h); return () => m.removeEventListener("change", h);
  }, [mode]);
  useEffect(() => { const h = (e: StorageEvent) => e.key === KEY && setModeState(read()); addEventListener("storage", h); return () => removeEventListener("storage", h); }, []);
  const setMode = useCallback((m: Mode) => { try { m === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, m); } catch { /* private mode */ } setModeState(m); }, []);
  return <Ctx.Provider value={{ mode, resolved, setMode }}>{children}</Ctx.Provider>;
}
export const useMode = () => useContext(Ctx);
