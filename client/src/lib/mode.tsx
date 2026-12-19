/**
 * Colour mode: "light" | "dark" | "system". The choice is kept in localStorage ("ay-theme");
 * "system" follows the device setting live. index.html applies it before first paint.
 */
import { hydrating } from "../content/snapshot";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Mode = "light" | "dark" | "system";
const KEY = "ay-theme";
const mq = () => window.matchMedia("(prefers-color-scheme: dark)");
const read = (): Mode => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "system"; } catch { return "system"; } };
const resolve = (m: Mode): "light" | "dark" => (m === "system" ? (mq().matches ? "dark" : "light") : m);
function apply(r: "light" | "dark") {
  document.documentElement.classList.toggle("dark", r === "dark");
  document.querySelector<HTMLMetaElement>("meta[name='theme-color']")?.setAttribute("content", r === "dark" ? "#0C0C0C" : "#F1F1EF");
}

const Ctx = createContext<{ mode: Mode; resolved: "light" | "dark"; setMode: (m: Mode) => void }>({ mode: "system", resolved: "light", setMode: () => {} });

export function ModeProvider({ children }: { children: ReactNode }) {
  // On the server and while hydrating prerendered HTML, start from "system" so the markup matches;
  // the stored choice is read right after (index.html already applied it before paint).
  const ssr = typeof window === "undefined" || hydrating();
  const [mode, setModeState] = useState<Mode>(() => (ssr ? "system" : read()));
  const [resolved, setResolved] = useState<"light" | "dark">(() => (ssr ? "light" : resolve(read())));
  const [synced, setSynced] = useState(!ssr);
  useEffect(() => { if (!synced) { setModeState(read()); setSynced(true); } }, [synced]);
  useEffect(() => {
    if (!synced) return;
    const r = resolve(mode); setResolved(r); apply(r);
    if (mode !== "system") return;
    const m = mq(); const h = () => { const x = resolve("system"); setResolved(x); apply(x); };
    m.addEventListener("change", h); return () => m.removeEventListener("change", h);
  }, [mode, synced]);
  useEffect(() => { const h = (e: StorageEvent) => e.key === KEY && setModeState(read()); addEventListener("storage", h); return () => removeEventListener("storage", h); }, []);
  const setMode = useCallback((m: Mode) => { try { m === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, m); } catch { /* private mode */ } setModeState(m); }, []);
  return <Ctx.Provider value={{ mode, resolved, setMode }}>{children}</Ctx.Provider>;
}
export const useMode = () => useContext(Ctx);
