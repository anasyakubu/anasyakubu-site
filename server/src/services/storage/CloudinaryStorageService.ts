import { v2 as cloudinary } from "cloudinary";
import type { StorageService, SavedFile, UploadOptions, CloudinaryConfig, ProviderSettings } from "./StorageService.js";
import { optimizeImage, safeFolder } from "./fileUtils.js";
import path from "node:path";

/** Shape of the error object the Cloudinary SDK throws. */
interface CloudinaryError extends Error {
  http_code?: number;
  error?: { message?: string; http_code?: number } | string;
}

/**
 * Turn the SDK's opaque "UnexpectedResponse" into a useful error that tells
 * the caller WHAT Cloudinary actually said (e.g. "Invalid credentials",
 * "Missing permissions", "Folder is not allowed", quota exceeded, etc.).
 */
function normalizeCloudinaryError(err: unknown, context: string): Error {
  const e = err as CloudinaryError;
  const httpCode = e?.http_code ?? (typeof e?.error === "object" ? e.error?.http_code : undefined);

  let detail: string;
  if (typeof e?.error === "string") detail = e.error;
  else if (e?.error && typeof e.error === "object" && e.error.message) detail = e.error.message;
  else if (e?.message) detail = e.message;
  else detail = String(err);

  // Common 403 explanations so the operator knows what to fix in the console.
  let hint = "";
  if (httpCode === 403) {
    hint =
      " — 403 from Cloudinary usually means: (a) this API key has upload permission " +
      "disabled (Settings → Access Keys), (b) the credentials belong to different " +
      "product environments, (c) account quota/plan limit reached, or (d) account " +
      "security settings block this media type / IP. Check Cloudinary Console → " +
      "Settings and your usage dashboard.";
  } else if (httpCode === 401) {
    hint = " — 401 means the cloud name / api key / api secret do not match.";
  }

  const wrapped = new Error(`[cloudinary:${context}] ${detail}${hint}`);
  (wrapped as any).http_code = httpCode;
  (wrapped as any).cause = err;
  return wrapped;
}

/**
 * Cloudinary. Images are uploaded as-is (Cloudinary does its own on-the-fly
 * transformations via URL) but we still downscale huge originals first to
 * save on quota. Delivery URLs use f_auto,q_auto so browsers get WebP/AVIF.
 */
export class CloudinaryStorageService implements StorageService {
  readonly driver = "cloudinary" as const;

  constructor(private cfg: CloudinaryConfig, private settings: ProviderSettings = {}) {
    const missing = (["cloudName", "apiKey", "apiSecret"] as const).filter((k) => !String(cfg[k] || "").trim());
    if (missing.length) throw new Error(`Cloudinary storage needs: ${missing.join(", ")}`);
  }

  private instance() {
    // Configure the shared singleton each call so whichever provider is
    // currently active wins. A single process only ever really serves one
    // active Cloudinary account at a time.
    cloudinary.config({
      cloud_name: this.cfg.cloudName,
      api_key: this.cfg.apiKey,
      api_secret: this.cfg.apiSecret,
      secure: true,
    });
    return cloudinary;
  }

  async save(buffer: Buffer, originalName: string, mimeType: string, opts: UploadOptions = {}): Promise<SavedFile> {
    const folder = safeFolder([this.cfg.folder || "anasyakubu", opts.folder].filter(Boolean).join("/"));

    const img = await optimizeImage(
      buffer,
      mimeType,
      opts.optimize ?? this.settings.optimizeImages ?? true,
      opts.maxWidth ?? this.settings.maxImageWidth ?? 1920
    );

    const base =
      path
        .basename(originalName || "file", path.extname(originalName || ""))
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "file";

    const isImage = mimeType.startsWith("image/") && mimeType !== "image/svg+xml";
    const cl = this.instance();

    const result = await new Promise<any>((resolve, reject) => {
      const stream = cl.uploader.upload_stream(
        {
          folder,
          public_id: `${base}-${Date.now().toString(36)}`,
          resource_type: isImage ? "image" : "auto",
          overwrite: false,
        },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.on("error", reject); // surface transport-level failures too
      stream.end(img.data);
    }).catch((err) => {
      // Re-throw with the real Cloudinary reason attached.
      console.error("[storage:cloudinary] upload failed", {
        cloudName: this.cfg.cloudName,
        folder,
        mimeType,
        httpCode: (err as CloudinaryError)?.http_code,
        error: (err as CloudinaryError)?.error ?? (err as Error)?.message,
      });
      throw normalizeCloudinaryError(err, "upload");
    });

    const url = isImage
      ? cl.url(result.public_id, { secure: true, fetch_format: "auto", quality: "auto" })
      : result.secure_url;

    return {
      url,
      key: `${result.resource_type}:${result.public_id}`,
      sizeBytes: result.bytes || img.data.length,
      width: result.width,
      height: result.height,
    };
  }

  async delete(key: string): Promise<void> {
    if (!key) return;
    const [resourceType, ...rest] = key.includes(":") ? key.split(":") : ["image", key];
    const publicId = rest.join(":");
    try {
      await this.instance().uploader.destroy(publicId, { resource_type: resourceType || "image" });
    } catch (err) {
      console.warn("[storage:cloudinary] delete failed:", (err as Error)?.message || err);
    }
  }

  async test() {
    try {
      const res = await this.instance().api.ping();
      return {
        ok: res?.status === "ok",
        message: `Cloudinary "${this.cfg.cloudName}" responded: ${res?.status}. Uploads go to folder "${this.cfg.folder || "anasyakubu"}".`,
      };
    } catch (err: any) {
      return {
        ok: false,
        message: normalizeCloudinaryError(err, "ping").message,
      };
    }
  }
}