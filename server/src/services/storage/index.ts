import { env } from "../../config/env.js";
import { StorageProvider, SECRET_FIELDS } from "../../models/StorageProvider.js";
import { decrypt } from "../../utils/crypto.js";
import type { StorageService, ProviderSettings } from "./StorageService.js";
import { LocalStorageService } from "./LocalStorageService.js";
import { FtpStorageService } from "./FtpStorageService.js";
import { S3StorageService } from "./S3StorageService.js";
import { CloudinaryStorageService } from "./CloudinaryStorageService.js";

export type Driver = "local" | "ftp" | "s3" | "cloudinary";

/** Build a driver instance from a plain config (secrets already decrypted). */
export function buildService(driver: Driver, config: any, settings: ProviderSettings = {}): StorageService {
  switch (driver) {
    case "ftp": return new FtpStorageService(config, settings);
    case "s3": return new S3StorageService(config, settings);
    case "cloudinary": return new CloudinaryStorageService(config, settings);
    case "local":
    default: return new LocalStorageService(config, settings);
  }
}

/** Decrypt the secret fields of a provider document's config. */
export function decryptedConfig(doc: { config?: any }): any {
  const cfg = { ...(doc.config || {}) };
  for (const f of SECRET_FIELDS) if (typeof cfg[f] === "string") cfg[f] = decrypt(cfg[f]);
  return cfg;
}

/** The provider defined by .env — used when nothing is configured in the admin. */
export function envFallbackService(): StorageService {
  const s = env.storage;
  const settings = { optimizeImages: s.optimizeImages, maxImageWidth: s.maxImageWidth };
  switch (s.driver) {
    case "ftp": return new FtpStorageService({ ...s.ftp, publicBaseUrl: s.publicAssetBaseUrl }, settings);
    case "s3": return new S3StorageService({ ...s.s3, publicBaseUrl: s.publicAssetBaseUrl }, settings);
    case "cloudinary": return new CloudinaryStorageService(s.cloudinary, settings);
    default: return new LocalStorageService({ uploadDir: s.uploadDir, publicBaseUrl: s.publicAssetBaseUrl }, settings);
  }
}

// Cache: active provider is looked up once per minute at most (cheap query,
// but uploads shouldn't hit Mongo every time) and invalidated on any change.
let cached: { service: StorageService; providerId: string | null; at: number } | null = null;
const TTL = 60_000;

export function invalidateStorageCache() { cached = null; }

export async function getActiveStorage(): Promise<{ service: StorageService; providerId: string | null }> {
  if (cached && Date.now() - cached.at < TTL) return cached;
  const active = await StorageProvider.findOne({ isActive: true });
  let service: StorageService;
  let providerId: string | null = null;
  if (active) {
    service = buildService(active.driver as Driver, decryptedConfig(active), { optimizeImages: active.optimizeImages, maxImageWidth: active.maxImageWidth });
    providerId = active.id;
  } else {
    service = envFallbackService();
  }
  cached = { service, providerId, at: Date.now() };
  return cached;
}

/** Service for the provider a specific asset was uploaded to (for deletes). */
export async function storageForProvider(providerId: string | null | undefined, driverHint?: string): Promise<StorageService | null> {
  if (providerId) {
    const doc = await StorageProvider.findById(providerId);
    if (doc) return buildService(doc.driver as Driver, decryptedConfig(doc), { optimizeImages: doc.optimizeImages, maxImageWidth: doc.maxImageWidth });
    return null;
  }
  // Uploaded with the .env fallback provider.
  const fb = envFallbackService();
  if (!driverHint || fb.driver === driverHint) return fb;
  return null;
}
