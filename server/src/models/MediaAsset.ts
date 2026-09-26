import mongoose, { Schema } from "mongoose";

const MediaAssetSchema = new Schema({
  url: { type: String, required: true },
  /** Key/path inside the provider (local path, FTP path, S3 key, Cloudinary public_id). */
  key: { type: String, required: true },
  /** Which storage provider holds the file ("env" = the .env fallback provider). */
  provider: { type: Schema.Types.ObjectId, ref: "StorageProvider", default: null },
  providerDriver: { type: String, default: "local" },
  originalName: { type: String, default: "" },
  altText: { type: String, default: "" },
  folder: { type: String, default: "" },
  mimeType: { type: String, default: "" },
  sizeBytes: { type: Number, default: 0 },
  width: { type: Number, default: 0 },
  height: { type: Number, default: 0 },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "AdminUser" },
}, { timestamps: true });

MediaAssetSchema.index({ createdAt: -1 });

export const MediaAsset = mongoose.model("MediaAsset", MediaAssetSchema);
