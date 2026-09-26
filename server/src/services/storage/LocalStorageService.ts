import fs from "node:fs";
import path from "node:path";
import { env } from "../../config/env.js";
import type { StorageService, SavedFile, UploadOptions, LocalConfig, ProviderSettings } from "./StorageService.js";
import { buildFilename, joinUrl, optimizeImage, safeFolder } from "./fileUtils.js";

const HARDENING = `# Managed by the Anas Yakubu CMS - never execute uploaded files.
<IfModule mod_rewrite.c>
  RewriteEngine Off
</IfModule>
RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .pl .py .jsp .asp .sh .cgi
RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .pl .py .jsp .asp .sh .cgi
<IfModule mod_php.c>
  php_flag engine off
</IfModule>
Options -ExecCGI -Indexes
`;

/** Writes to the server's own disk. On cPanel point uploadDir at public_html/uploads. */
export class LocalStorageService implements StorageService {
  readonly driver = "local" as const;
  private readonly root: string;
  private readonly publicBase: string;

  constructor(private cfg: LocalConfig = {}, private settings: ProviderSettings = {}) {
    this.root = path.resolve(cfg.uploadDir || env.storage.uploadDir);
    this.publicBase = (cfg.publicBaseUrl || env.storage.publicAssetBaseUrl || env.storage.routePath).replace(/\/+$/, "");
    try {
      fs.mkdirSync(this.root, { recursive: true });
    } catch (err) {
      throw new Error(`Cannot create upload folder ${this.root} (${(err as Error)?.message}). On Vercel/serverless use FTP, S3 or Cloudinary instead.`);
    }
    const htaccess = path.join(this.root, ".htaccess");
    if (!fs.existsSync(htaccess)) { try { fs.writeFileSync(htaccess, HARDENING); } catch { /* ignore */ } }
  }

  async save(buffer: Buffer, originalName: string, mimeType: string, opts: UploadOptions = {}): Promise<SavedFile> {
    const dir = safeFolder(opts.folder);
    const filename = buildFilename(originalName, mimeType);
    const img = await optimizeImage(buffer, mimeType, opts.optimize ?? this.settings.optimizeImages ?? true, opts.maxWidth ?? this.settings.maxImageWidth ?? 1920);
    const targetDir = dir ? path.join(this.root, dir) : this.root;
    await fs.promises.mkdir(targetDir, { recursive: true });
    await fs.promises.writeFile(path.join(targetDir, filename), img.data);
    const key = dir ? `${dir}/${filename}` : filename;
    return { url: joinUrl(this.publicBase, key), key, sizeBytes: img.data.length, width: img.width, height: img.height };
  }

  async delete(key: string): Promise<void> {
    if (!key) return;
    const filePath = path.resolve(this.root, key);
    const root = path.resolve(this.root) + path.sep;
    if (!filePath.startsWith(root)) return; // never escape the upload root
    await fs.promises.unlink(filePath).catch(() => {});
  }

  async test() {
    try {
      const probe = path.join(this.root, `.write-test-${Date.now()}`);
      await fs.promises.writeFile(probe, "ok");
      await fs.promises.unlink(probe);
      return { ok: true, message: `Writable: ${this.root}. Public URL prefix: ${this.publicBase}` };
    } catch (err) {
      return { ok: false, message: `Cannot write to ${this.root}: ${(err as Error)?.message}` };
    }
  }
}
