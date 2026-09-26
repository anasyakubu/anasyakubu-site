import type { Response, NextFunction, Request } from "express";
import { MediaAsset } from "../models/MediaAsset.js";
import { getActiveStorage, storageForProvider } from "../services/storage/index.js";
import type { AuthedRequest } from "../middleware/auth.js";

export async function listMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(120, Number(req.query.limit) || 48);
    const q: any = {};
    const search = String(req.query.search || "");
    if (search) q.$or = [
      { originalName: { $regex: search, $options: "i" } },
      { altText: { $regex: search, $options: "i" } },
      { key: { $regex: search, $options: "i" } },
    ];
    if (req.query.folder) q.folder = String(req.query.folder);
    if (req.query.type === "image") q.mimeType = { $regex: "^image/" };
    const [items, total, folders] = await Promise.all([
      MediaAsset.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      MediaAsset.countDocuments(q),
      MediaAsset.distinct("folder"),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit), folders: folders.filter(Boolean).sort() });
  } catch (e) { next(e); }
}

export async function uploadMedia(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const files = (req.files as Express.Multer.File[] | undefined) || (req.file ? [req.file] : []);
    if (!files.length) return res.status(400).json({ error: "No file uploaded" });
    const folder = String(req.body.folder || "").trim();
    const { service, providerId } = await getActiveStorage();
    const created = [];
    for (const f of files) {
      const saved = await service.save(f.buffer, f.originalname, f.mimetype, { folder });
      created.push(await MediaAsset.create({
        url: saved.url,
        key: saved.key,
        provider: providerId,
        providerDriver: service.driver,
        originalName: f.originalname,
        folder,
        mimeType: f.mimetype,
        sizeBytes: saved.sizeBytes,
        width: saved.width || 0,
        height: saved.height || 0,
        altText: req.body.altText || "",
        uploadedBy: req.user?.id,
      }));
    }
    res.status(201).json(created.length === 1 ? created[0] : { items: created });
  } catch (e) { next(e); }
}

export async function updateMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const updates: any = {};
    if (req.body.altText !== undefined) updates.altText = req.body.altText;
    if (req.body.folder !== undefined) updates.folder = String(req.body.folder).trim();
    const asset = await MediaAsset.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!asset) return res.status(404).json({ error: "Asset not found" });
    res.json(asset);
  } catch (e) { next(e); }
}

export async function deleteMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const asset = await MediaAsset.findByIdAndDelete(req.params.id);
    if (!asset) return res.status(404).json({ error: "Asset not found" });
    const service = await storageForProvider(asset.provider ? String(asset.provider) : null, asset.providerDriver);
    if (service) await service.delete(asset.key);
    res.json({ ok: true });
  } catch (e) { next(e); }
}
