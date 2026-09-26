import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadBucketCommand } from "@aws-sdk/client-s3";
import type { StorageService, SavedFile, UploadOptions, S3Config, ProviderSettings } from "./StorageService.js";
import { buildFilename, joinUrl, optimizeImage, safeFolder } from "./fileUtils.js";

/**
 * AWS S3 and every S3-compatible service: Cloudflare R2, DigitalOcean Spaces,
 * Backblaze B2, Wasabi, MinIO... just set `endpoint` for non-AWS hosts.
 * Set `publicBaseUrl` to the bucket's public/CDN URL if objects are not
 * addressable at the default https://bucket.s3.region.amazonaws.com URL.
 */
export class S3StorageService implements StorageService {
  readonly driver = "s3" as const;
  private client: S3Client;

  constructor(private cfg: S3Config, private settings: ProviderSettings = {}) {
    const missing = (["bucket", "accessKeyId", "secretAccessKey"] as const).filter((k) => !String(cfg[k] || "").trim());
    if (missing.length) throw new Error(`S3 storage needs: ${missing.join(", ")}`);
    this.client = new S3Client({
      region: cfg.region || "us-east-1",
      endpoint: cfg.endpoint || undefined,
      forcePathStyle: !!cfg.forcePathStyle,
      credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    });
  }

  private publicUrl(key: string) {
    if (this.cfg.publicBaseUrl) return joinUrl(this.cfg.publicBaseUrl, key);
    if (this.cfg.endpoint) {
      const ep = this.cfg.endpoint.replace(/\/+$/, "");
      return this.cfg.forcePathStyle
        ? `${ep}/${this.cfg.bucket}/${key}`
        : ep.replace(/^https?:\/\//, (m) => `${m}${this.cfg.bucket}.`) + `/${key}`;
    }
    return `https://${this.cfg.bucket}.s3.${this.cfg.region || "us-east-1"}.amazonaws.com/${key}`;
  }

  async save(buffer: Buffer, originalName: string, mimeType: string, opts: UploadOptions = {}): Promise<SavedFile> {
    const dir = safeFolder([this.cfg.prefix, opts.folder].filter(Boolean).join("/"));
    const filename = buildFilename(originalName, mimeType);
    const key = dir ? `${dir}/${filename}` : filename;
    const img = await optimizeImage(buffer, mimeType, opts.optimize ?? this.settings.optimizeImages ?? true, opts.maxWidth ?? this.settings.maxImageWidth ?? 1920);
    const acl = (this.cfg.acl || "").trim();
    await this.client.send(new PutObjectCommand({
      Bucket: this.cfg.bucket,
      Key: key,
      Body: img.data,
      ContentType: mimeType,
      CacheControl: "public, max-age=31536000, immutable",
      ...(acl && acl !== "none" ? { ACL: acl as any } : {}),
    }));
    return { url: this.publicUrl(key), key, sizeBytes: img.data.length, width: img.width, height: img.height };
  }

  async delete(key: string): Promise<void> {
    if (!key) return;
    try { await this.client.send(new DeleteObjectCommand({ Bucket: this.cfg.bucket, Key: key })); }
    catch (err) { console.warn("[storage:s3] delete failed:", (err as Error)?.message || err); }
  }

  async test() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.cfg.bucket }));
      return { ok: true, message: `Bucket "${this.cfg.bucket}" is reachable. Files will be served from ${this.publicUrl("example.jpg")}` };
    } catch (err) {
      return { ok: false, message: `Cannot access bucket "${this.cfg.bucket}": ${(err as Error)?.message || err}` };
    }
  }
}
