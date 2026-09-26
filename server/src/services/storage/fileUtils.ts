import path from "node:path";
import crypto from "node:crypto";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
  "image/avif": ".avif",
  "application/pdf": ".pdf",
  "video/mp4": ".mp4",
};

const OPTIMIZABLE = ["image/jpeg", "image/png", "image/webp"];

/** Collapse a user-supplied folder to safe path segments ("Projects/2025" -> "projects/2025"). */
export function safeFolder(folder?: string): string {
  if (!folder) return "";
  return folder
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, "-")
    .split("/")
    .map((s) => s.replace(/^[-.]+|[-.]+$/g, ""))
    .filter(Boolean)
    .join("/");
}

/** Collision-proof, URL-safe filename ("Site Plan.PNG" -> "site-plan-9f3a....png"). */
export function buildFilename(originalName: string, mimeType: string): string {
  const id = crypto.randomBytes(6).toString("hex");
  const ext = (path.extname(originalName || "").toLowerCase() || EXT_BY_MIME[mimeType] || "").slice(0, 10);
  const base =
    path.basename(originalName || "", path.extname(originalName || ""))
      .toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "file";
  return `${base}-${id}${ext}`;
}

export interface OptimizedImage { data: Buffer; width?: number; height?: number }

/**
 * Downscale + re-encode raster images so a 6MB phone photo never lands in the
 * media library as-is. sharp is imported lazily: if its native binary fails
 * on a host we fall back to the original bytes instead of breaking uploads.
 */
export async function optimizeImage(buffer: Buffer, mimeType: string, enabled: boolean, maxWidth: number): Promise<OptimizedImage> {
  if (!enabled || !OPTIMIZABLE.includes(mimeType)) return { data: buffer };
  try {
    const sharp = (await import("sharp")).default;
    const img = sharp(buffer).rotate().resize({ width: maxWidth || 1920, withoutEnlargement: true });
    let out: Buffer;
    if (mimeType === "image/png") out = await img.png({ compressionLevel: 9 }).toBuffer();
    else if (mimeType === "image/webp") out = await img.webp({ quality: 82 }).toBuffer();
    else out = await img.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    const meta = await sharp(out).metadata();
    return { data: out, width: meta.width, height: meta.height };
  } catch (err) {
    console.warn("[storage] image optimization skipped:", (err as Error)?.message || err);
    return { data: buffer };
  }
}

export function joinUrl(base: string, key: string) {
  return `${base.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`;
}
