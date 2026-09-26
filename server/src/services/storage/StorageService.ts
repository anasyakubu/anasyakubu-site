export interface SavedFile {
  /** Browser-usable URL (absolute for remote providers, /uploads/... for local dev). */
  url: string;
  /** Provider-specific key: relative path, S3 key, or Cloudinary public_id. */
  key: string;
  sizeBytes: number;
  width?: number;
  height?: number;
}

export interface UploadOptions {
  folder?: string;
  optimize?: boolean;
  maxWidth?: number;
}

/**
 * Every upload destination implements this. Controllers never talk to a
 * specific driver — they ask `getStorage()` for the active provider.
 */
export interface StorageService {
  readonly driver: "local" | "ftp" | "s3" | "cloudinary";
  save(buffer: Buffer, originalName: string, mimeType: string, opts?: UploadOptions): Promise<SavedFile>;
  delete(key: string): Promise<void>;
  /** Lightweight connectivity check used by the "Test connection" button. */
  test(): Promise<{ ok: boolean; message: string }>;
}

// ----- typed configs --------------------------------------------------------
export interface LocalConfig { uploadDir?: string; publicBaseUrl?: string }
export interface FtpConfig {
  host: string; port?: number; user: string; password: string;
  secure?: boolean; rejectUnauthorized?: boolean; baseDir?: string; publicBaseUrl: string;
}
export interface S3Config {
  bucket: string; region?: string; endpoint?: string; accessKeyId: string; secretAccessKey: string;
  forcePathStyle?: boolean; acl?: string; prefix?: string; publicBaseUrl?: string;
}
export interface CloudinaryConfig { cloudName: string; apiKey: string; apiSecret: string; folder?: string }

export interface ProviderSettings {
  optimizeImages?: boolean;
  maxImageWidth?: number;
}
