import { Readable } from "node:stream";
import { Client as FtpClient } from "basic-ftp";
import type { StorageService, SavedFile, UploadOptions, FtpConfig, ProviderSettings } from "./StorageService.js";
import { buildFilename, joinUrl, optimizeImage, safeFolder } from "./fileUtils.js";

/**
 * Pushes uploads to a hosting account over FTP/FTPS. Typical use: API on
 * Vercel, images served by cPanel from public_html/uploads.
 */
export class FtpStorageService implements StorageService {
  readonly driver = "ftp" as const;

  constructor(private cfg: FtpConfig, private settings: ProviderSettings = {}) {
    const missing = (["host", "user", "password", "publicBaseUrl"] as const).filter((k) => !String(cfg[k] || "").trim());
    if (missing.length) throw new Error(`FTP storage needs: ${missing.join(", ")}`);
  }

  private async withClient<T>(fn: (client: FtpClient) => Promise<T>): Promise<T> {
    const client = new FtpClient(30000);
    try {
      try {
        await client.access({
          host: this.cfg.host,
          port: Number(this.cfg.port || 21),
          user: this.cfg.user,
          password: this.cfg.password,
          secure: this.cfg.secure ?? true,
          secureOptions: { rejectUnauthorized: this.cfg.rejectUnauthorized ?? false },
        });
      } catch (err) {
        throw new Error(`FTP connection to ${this.cfg.host} failed (${(err as Error)?.message}). Check host/user/password, or disable "secure" if the host has no TLS.`);
      }
      return await fn(client);
    } finally {
      client.close();
    }
  }

  private base() { return (this.cfg.baseDir || "/").replace(/\/+$/, "") || "/"; }

  private async enterDir(client: FtpClient, dir: string) {
    const candidates = [dir];
    const stripped = dir.replace(/^\/public_html(\/|$)/, "/");
    if (stripped !== dir) candidates.push(stripped);
    let lastErr: unknown;
    for (const c of candidates) {
      try { await client.ensureDir(c || "/"); return; } catch (err) { lastErr = err; }
    }
    throw new Error(`Could not open or create remote folder "${dir}" (${(lastErr as Error)?.message}). If the FTP account is scoped to the uploads folder, set baseDir to "/".`);
  }

  async save(buffer: Buffer, originalName: string, mimeType: string, opts: UploadOptions = {}): Promise<SavedFile> {
    const dir = safeFolder(opts.folder);
    const filename = buildFilename(originalName, mimeType);
    const img = await optimizeImage(buffer, mimeType, opts.optimize ?? this.settings.optimizeImages ?? true, opts.maxWidth ?? this.settings.maxImageWidth ?? 1920);
    const remoteDir = dir ? `${this.base() === "/" ? "" : this.base()}/${dir}` : this.base();
    await this.withClient(async (client) => {
      await this.enterDir(client, remoteDir);
      await client.uploadFrom(Readable.from(img.data), filename);
    });
    const key = dir ? `${dir}/${filename}` : filename;
    return { url: joinUrl(this.cfg.publicBaseUrl, key), key, sizeBytes: img.data.length, width: img.width, height: img.height };
  }

  async delete(key: string): Promise<void> {
    if (!key || key.includes("..")) return;
    try {
      await this.withClient(async (client) => {
        const parts = key.split("/");
        const file = parts.pop() as string;
        const remoteDir = parts.length ? `${this.base() === "/" ? "" : this.base()}/${parts.join("/")}` : this.base();
        await this.enterDir(client, remoteDir);
        await client.remove(file);
      });
    } catch (err) {
      console.warn("[storage:ftp] delete failed:", (err as Error)?.message || err);
    }
  }

  async test() {
    try {
      await this.withClient(async (client) => { await this.enterDir(client, this.base()); });
      return { ok: true, message: `Connected to ${this.cfg.host}; folder "${this.base()}" is reachable.` };
    } catch (err) {
      return { ok: false, message: (err as Error)?.message || String(err) };
    }
  }
}
