import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || "http://localhost:5000").replace(/\/+$/, "");

// The API sets an httpOnly cookie on login, but when the admin panel and the
// API are on different sites, browsers may drop third-party cookies. So we
// also keep the token from the login response and send it as a Bearer header.
const TOKEN_KEY = "dl_admin_token";
export function getToken(): string | null { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } }
export function setToken(token: string | null) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

export const api = axios.create({ baseURL: API_URL, withCredentials: true });
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Resolve a stored asset URL: absolute URLs pass through, /uploads/... resolves to the API host. */
export function assetUrl(path?: string) {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) return path;
  // Files bundled with the site itself (built-in logo etc.) are served by the website, not the API.
  if (/^\/(assets|src|@fs|images|brand|covers|og)\//.test(path) || /^\/[\w.-]+\.(png|ico|jpe?g|svg|webp|webmanifest)$/.test(path)) return path;
  return `${SERVER_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function errMsg(e: any): string {
  return e?.response?.data?.error || e?.message || "Something went wrong. Try again.";
}
