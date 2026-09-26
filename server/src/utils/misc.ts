/** Remove Mongo operator keys ($…, dotted) anywhere in an object from the request body. */
export function stripOperators<T>(v: T, depth = 0): T {
  if (depth > 10 || !v || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map((x) => stripOperators(x, depth + 1)) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (!k.startsWith("$") && !k.includes(".")) out[k] = stripOperators(val, depth + 1);
  return out as T;
}
export const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
export const isEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);
export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Rows → CSV text (Excel-friendly, with BOM). */
export function toCsv(rows: Record<string, unknown>[], columns: [string, string][]) {
  const cell = (v: unknown) => { const s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join("; ") : String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return "\ufeff" + [columns.map(([, h]) => h).join(","), ...rows.map((r) => columns.map(([k]) => cell(r[k])).join(","))].join("\r\n");
}
