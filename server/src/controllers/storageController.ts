import type { Request, Response, NextFunction } from "express";
import { StorageProvider, SECRET_FIELDS } from "../models/StorageProvider.js";
import { buildService, decryptedConfig, invalidateStorageCache, envFallbackService, type Driver } from "../services/storage/index.js";
import { encrypt, isEncrypted } from "../utils/crypto.js";
import { env } from "../config/env.js";

const MASK = "••••••••";

function present(doc: any) {
  const o = doc.toObject ? doc.toObject() : { ...doc };
  o.config = { ...(o.config || {}) };
  for (const f of SECRET_FIELDS) if (o.config[f]) o.config[f] = MASK;
  return o;
}

/** Merge incoming config: keep the stored secret when the client sends back the mask. */
function mergeConfig(existing: any, incoming: any) {
  const out = { ...(existing || {}) , ...(incoming || {}) };
  for (const f of SECRET_FIELDS) {
    const v = incoming?.[f];
    if (v === undefined || v === MASK) { if (existing?.[f]) out[f] = existing[f]; else delete out[f]; }
    else if (v === "") delete out[f];
    else out[f] = isEncrypted(v) ? v : encrypt(String(v));
  }
  return out;
}

export async function listProviders(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await StorageProvider.find().sort({ isActive: -1, createdAt: 1 });
    const fallback = envFallbackService();
    res.json({
      items: items.map(present),
      fallback: { driver: fallback.driver, note: "Used when no provider is active (configured from the server's .env)." },
      envDriver: env.storage.driver,
    });
  } catch (e) { next(e); }
}

export async function createProvider(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, driver, config, optimizeImages, maxImageWidth, isActive } = req.body || {};
    if (!name || !driver) return res.status(400).json({ error: "Name and driver are required" });
    if (!["local", "ftp", "s3", "cloudinary"].includes(driver)) return res.status(400).json({ error: "Unknown driver" });
    const doc = await StorageProvider.create({
      name, driver, config: mergeConfig({}, config), optimizeImages: optimizeImages ?? true, maxImageWidth: maxImageWidth || 1920, isActive: false,
    });
    if (isActive) { await StorageProvider.updateMany({}, { isActive: false }); doc.isActive = true; await doc.save(); }
    invalidateStorageCache();
    res.status(201).json(present(doc));
  } catch (e) { next(e); }
}

export async function updateProvider(req: Request, res: Response, next: NextFunction) {
  try {
    const doc = await StorageProvider.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Provider not found" });
    const { name, driver, config, optimizeImages, maxImageWidth } = req.body || {};
    if (name !== undefined) doc.name = name;
    if (driver !== undefined && ["local", "ftp", "s3", "cloudinary"].includes(driver)) doc.driver = driver;
    if (config !== undefined) doc.config = mergeConfig(doc.config, config);
    if (optimizeImages !== undefined) doc.optimizeImages = !!optimizeImages;
    if (maxImageWidth !== undefined) doc.maxImageWidth = Number(maxImageWidth) || 1920;
    doc.markModified("config");
    await doc.save();
    invalidateStorageCache();
    res.json(present(doc));
  } catch (e) { next(e); }
}

export async function activateProvider(req: Request, res: Response, next: NextFunction) {
  try {
    const doc = await StorageProvider.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Provider not found" });
    // Fail fast rather than activating a broken destination.
    const svc = buildService(doc.driver as Driver, decryptedConfig(doc), { optimizeImages: doc.optimizeImages, maxImageWidth: doc.maxImageWidth });
    const result = await svc.test();
    doc.lastTestedAt = new Date(); doc.lastTestOk = result.ok; doc.lastTestMessage = result.message;
    if (!result.ok) { await doc.save(); return res.status(400).json({ error: `Connection test failed: ${result.message}` }); }
    await StorageProvider.updateMany({ _id: { $ne: doc._id } }, { isActive: false });
    doc.isActive = true;
    await doc.save();
    invalidateStorageCache();
    res.json(present(doc));
  } catch (e) { next(e); }
}

export async function deactivateAll(_req: Request, res: Response, next: NextFunction) {
  try {
    await StorageProvider.updateMany({}, { isActive: false });
    invalidateStorageCache();
    res.json({ ok: true });
  } catch (e) { next(e); }
}

export async function testProvider(req: Request, res: Response, next: NextFunction) {
  try {
    let driver: Driver, config: any, settings: any = {};
    let doc: any = null;
    if (req.params.id && req.params.id !== "draft") {
      doc = await StorageProvider.findById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Provider not found" });
      driver = doc.driver; config = mergeConfig(doc.config, req.body?.config); settings = { optimizeImages: doc.optimizeImages, maxImageWidth: doc.maxImageWidth };
      config = decryptedConfig({ config });
    } else {
      driver = req.body?.driver; config = req.body?.config || {};
    }
    let result: { ok: boolean; message: string };
    try { result = await buildService(driver, config, settings).test(); }
    catch (err) { result = { ok: false, message: (err as Error)?.message || String(err) }; }
    if (doc) { doc.lastTestedAt = new Date(); doc.lastTestOk = result.ok; doc.lastTestMessage = result.message; await doc.save(); }
    res.json(result);
  } catch (e) { next(e); }
}

export async function deleteProvider(req: Request, res: Response, next: NextFunction) {
  try {
    const doc = await StorageProvider.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Provider not found" });
    if (doc.isActive) return res.status(400).json({ error: "Deactivate this provider (or activate another one) before deleting it" });
    await doc.deleteOne();
    invalidateStorageCache();
    res.json({ ok: true });
  } catch (e) { next(e); }
}
