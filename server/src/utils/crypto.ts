import crypto from "node:crypto";
import { env } from "../config/env.js";

// AES-256-GCM encryption for secrets (FTP passwords, S3 keys, Cloudinary
// secrets) that the admin panel saves into MongoDB. The key is derived from
// ENCRYPTION_KEY (or JWT_SECRET) so a database dump alone does not leak them.
const KEY = crypto.createHash("sha256").update(env.encryptionKey).digest();
const PREFIX = "enc:v1:";

export function encrypt(plain: string): string {
  if (!plain) return "";
  if (plain.startsWith(PREFIX)) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, enc]).toString("base64");
}

export function decrypt(value: string): string {
  if (!value) return "";
  if (!value.startsWith(PREFIX)) return value; // legacy / plaintext
  try {
    const buf = Buffer.from(value.slice(PREFIX.length), "base64");
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Could not decrypt a stored secret. Did ENCRYPTION_KEY / JWT_SECRET change? Re-enter the credentials in Storage settings.");
  }
}

export const isEncrypted = (v: string) => typeof v === "string" && v.startsWith(PREFIX);
