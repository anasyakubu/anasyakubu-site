import mongoose, { Schema } from "mongoose";

/**
 * A configured upload destination. Any number can exist; exactly one is
 * `isActive` and receives new uploads. Old files keep pointing at the
 * provider they were uploaded to, so switching is safe at any time.
 *
 * `config` shape depends on `driver`:
 *   local      { uploadDir?, publicBaseUrl? }
 *   ftp        { host, port, user, password, secure, rejectUnauthorized, baseDir, publicBaseUrl }
 *   s3         { bucket, region, endpoint?, accessKeyId, secretAccessKey, forcePathStyle?, acl?, prefix?, publicBaseUrl? }
 *   cloudinary { cloudName, apiKey, apiSecret, folder? }
 * Secret fields (password, secretAccessKey, apiSecret) are encrypted at rest.
 */
const StorageProviderSchema = new Schema({
  name: { type: String, required: true },
  driver: { type: String, enum: ["local", "ftp", "s3", "cloudinary"], required: true },
  isActive: { type: Boolean, default: false },
  optimizeImages: { type: Boolean, default: true },
  maxImageWidth: { type: Number, default: 1920 },
  config: { type: Schema.Types.Mixed, default: {} },
  lastTestedAt: { type: Date },
  lastTestOk: { type: Boolean },
  lastTestMessage: { type: String, default: "" },
}, { timestamps: true });

export const StorageProvider = mongoose.model("StorageProvider", StorageProviderSchema);

export const SECRET_FIELDS = ["password", "secretAccessKey", "apiSecret"];
