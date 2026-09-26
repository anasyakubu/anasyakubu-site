import type { Request } from "express";
import { createRequire } from "node:module";

/**
 * Visitor location from the request. Hosting headers win (Cloudflare, Vercel,
 * Fastly, App Engine); otherwise the bundled offline GeoLite database from the
 * optional `geoip-lite` package is used. No external API calls.
 */
const require = createRequire(import.meta.url);
let geoip: { lookup: (ip: string) => { country: string; region: string; city: string } | null } | null | undefined;
function geo() {
  if (geoip === undefined) { try { geoip = require("geoip-lite"); } catch { geoip = null; } }
  return geoip;
}

let names: Intl.DisplayNames | null = null;
try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { names = null; }
export const countryName = (code: string) => { try { return code && names ? names.of(code.toUpperCase()) || code : code; } catch { return code; } };

export function clientIp(req: Request) {
  const h = (k: string) => String(req.headers[k] || "").split(",")[0].trim();
  const ip = h("cf-connecting-ip") || h("x-real-ip") || h("x-forwarded-for") || req.ip || req.socket.remoteAddress || "";
  return ip.replace(/^::ffff:/, "");
}

const dec = (v: unknown) => { try { return decodeURIComponent(String(v || "")); } catch { return String(v || ""); } };

export function locate(req: Request, ip: string) {
  const hd = req.headers;
  let country = String(hd["cf-ipcountry"] || hd["x-vercel-ip-country"] || hd["x-appengine-country"] || hd["x-country-code"] || "").toUpperCase();
  let region = dec(hd["x-vercel-ip-country-region"] || hd["cf-region"] || hd["x-appengine-region"] || "");
  let city = dec(hd["x-vercel-ip-city"] || hd["cf-ipcity"] || hd["x-appengine-city"] || "");
  if ((!country || !city) && ip && !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1|fc|fd)/.test(ip)) {
    const g = geo()?.lookup(ip);
    if (g) { country = country || g.country; region = region || g.region; city = city || g.city; }
  }
  if (country === "XX" || country === "T1") country = "";
  return { country, countryName: countryName(country), region, city };
}
