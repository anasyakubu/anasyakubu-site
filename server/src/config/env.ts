import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}
function list(value: string | undefined): string[] {
  return (value || "").split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
}

const clientUrls = list(process.env.CLIENT_URL);
if (clientUrls.length === 0) clientUrls.push("http://localhost:5173");

const nodeEnv = process.env.NODE_ENV || "development";

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  mongoUri: process.env.MONGODB_URI || "mongodb://localhost:27017/anasyakubu-db",
  // Always connect to this database, whatever the connection string says (default: anasyakubu-db).
  mongoName: process.env.DB_NAME || "anasyakubu-db",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  /** Used to encrypt storage-provider secrets saved from the admin panel. */
  encryptionKey: process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || "dev-secret-change-me",
  clientUrl: clientUrls[0],
  clientUrls,
  /** The public site's canonical domain (used in the API's sitemap). Defaults to the first CLIENT_URL. */
  siteUrl: (process.env.SITE_URL || clientUrls[0] || "").trim().replace(/\/+$/, ""),
  /**
   * Deploy hook URLs (Vercel and/or Netlify, comma-separated). The site's pages are prerendered at build
   * time, so publishing content triggers these to rebuild the site. Optional.
   */
  rebuildHooks: list(process.env.SITE_REBUILD_HOOK_URLS),

  /**
   * Fallback storage settings, used only when no provider has been configured
   * (and activated) from the admin panel > Storage. Everything here can also be
   * set from the UI, which is the recommended way.
   */
  storage: {
    driver: (process.env.STORAGE_DRIVER || "s3").trim().toLowerCase(),
    uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads")),
    publicAssetBaseUrl: (process.env.PUBLIC_ASSET_BASE_URL || "").trim().replace(/\/+$/, ""),
    routePath: process.env.UPLOADS_ROUTE_PATH || "/uploads",
    serveUploads: bool(process.env.SERVE_UPLOADS, true),
    optimizeImages: bool(process.env.OPTIMIZE_IMAGES, true),
    maxImageWidth: Number(process.env.MAX_IMAGE_WIDTH || 1920),
    ftp: {
      host: process.env.FTP_HOST || "",
      port: Number(process.env.FTP_PORT || 21),
      user: process.env.FTP_USER || "",
      password: process.env.FTP_PASSWORD || "",
      secure: bool(process.env.FTP_SECURE, true),
      rejectUnauthorized: bool(process.env.FTP_REJECT_UNAUTHORIZED, false),
      baseDir: (process.env.FTP_BASE_DIR || "/").trim(),
    },
    s3: {
      bucket: process.env.S3_BUCKET || "",
      region: process.env.S3_REGION || "us-east-1",
      endpoint: process.env.S3_ENDPOINT || "",
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      forcePathStyle: bool(process.env.S3_FORCE_PATH_STYLE, false),
      acl: process.env.S3_ACL ?? "",
      prefix: process.env.S3_PREFIX || "",
    },
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
      apiKey: process.env.CLOUDINARY_API_KEY || "",
      apiSecret: process.env.CLOUDINARY_API_SECRET || "",
      folder: process.env.CLOUDINARY_FOLDER || "anasyakubu",
    },
  },

  cookie: {
    sameSite: ((process.env.COOKIE_SAME_SITE || "").trim().toLowerCase() ||
      (nodeEnv === "production" ? "none" : "lax")) as "none" | "lax" | "strict",
    secure: bool(process.env.COOKIE_SECURE, nodeEnv === "production"),
  },

  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "Anas Yakubu <no-reply@anasyakubu.dev>",
  },
  contactRecipient: process.env.CONTACT_FORM_RECIPIENT_EMAIL || "",
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || "yakubuanas04@gmail.com",
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!",
};
