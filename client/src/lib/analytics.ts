/**
 * Privacy-light visitor tracking for Admin → Analytics.
 * One request per page view (path, referrer, screen, language); the server
 * adds country / region / city from the IP address and parses the browser.
 * Time on page is sent with navigator.sendBeacon when the visitor leaves.
 */
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { api, API_URL } from "./api";
import { useTheme } from "../theme/ThemeContext";

const rid = () => (crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, "").slice(0, 24);

function ids() {
  let isNew = false, visitorId = "", sessionId = "";
  try {
    visitorId = localStorage.getItem("dl_vid") || "";
    if (!visitorId) { visitorId = rid(); localStorage.setItem("dl_vid", visitorId); isNew = true; }
    const raw = sessionStorage.getItem("dl_sid");
    const s = raw ? JSON.parse(raw) as { id: string; last: number } : null;
    sessionId = s && Date.now() - s.last < 30 * 60000 ? s.id : rid();
    sessionStorage.setItem("dl_sid", JSON.stringify({ id: sessionId, last: Date.now() }));
  } catch { visitorId = visitorId || "anon"; sessionId = sessionId || rid(); }
  return { visitorId, sessionId, isNew };
}

export function usePageTracking() {
  const { theme, loaded } = useTheme();
  const { pathname, search } = useLocation();
  const current = useRef<{ id: string; start: number } | null>(null);
  const prevPath = useRef<string>("");

  const flush = () => {
    const c = current.current;
    if (!c) return;
    current.current = null;
    const seconds = Math.round((Date.now() - c.start) / 1000);
    if (seconds < 1) return;
    const body = JSON.stringify({ id: c.id, seconds });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon(`${API_URL}/track/ping`, new Blob([body], { type: "text/plain" }));
      else api.post("/track/ping", body, { headers: { "Content-Type": "text/plain" } }).catch(() => {});
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onHide); };
  }, []);

  useEffect(() => {
    if (!loaded || theme.analytics?.enabled === false) return;
    if (pathname.startsWith("/admin")) return;
    if (new URLSearchParams(search).get("preview") === "1") return;
    if (theme.analytics?.respectDoNotTrack && (navigator.doNotTrack === "1" || (window as any).globalPrivacyControl)) return;
    flush();
    const t = window.setTimeout(() => {
      const { visitorId, sessionId, isNew } = ids();
      const q = new URLSearchParams(search);
      const referrer = prevPath.current ? `${window.location.origin}${prevPath.current}` : document.referrer;
      prevPath.current = pathname;
      api.post<{ id: string }>("/track", {
        path: pathname, title: document.title, referrer, visitorId, sessionId, isNew,
        screen: `${window.screen.width}x${window.screen.height}`, language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        utmSource: q.get("utm_source") || "", utmMedium: q.get("utm_medium") || "", utmCampaign: q.get("utm_campaign") || "",
      }).then((r) => { if (r.data?.id) current.current = { id: r.data.id, start: Date.now() }; }).catch(() => {});
    }, 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, loaded]);
}
