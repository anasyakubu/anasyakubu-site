import type { Request, Response, NextFunction } from "express";
import type { Model } from "mongoose";

interface FactoryOpts {
  /** Fields never accepted from the admin body (e.g. counters). */
  readonly?: string[];
  sort?: Record<string, 1 | -1>;
  transform?: (body: any, req: Request) => any | Promise<any>;
  searchFields?: string[];
}

// Generic admin CRUD used by simple collections (services, achievements, ...).
export function crudFactory(model: Model<any>, opts: FactoryOpts = {}) {
  const sort = opts.sort || { order: 1, createdAt: -1 };

  const prepare = async (req: Request) => {
    const raw = { ...(req.body || {}) };
    for (const k of ["_id", "__v", "createdAt", "updatedAt", ...(opts.readonly || [])]) delete raw[k];
    for (const k of Object.keys(raw)) if (k.startsWith("$") || k.includes(".")) delete raw[k];
    return opts.transform ? await opts.transform(raw, req) : raw;
  };

  return {
    list: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(500, Number(req.query.limit) || 50);
        const q: any = {};
        const search = String(req.query.search || "");
        if (search && opts.searchFields?.length) {
          const safe = search.slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          q.$or = opts.searchFields.map((f) => ({ [f]: { $regex: safe, $options: "i" } }));
        }
        const [items, total] = await Promise.all([
          model.find(q).sort(sort).skip((page - 1) * limit).limit(limit),
          model.countDocuments(q),
        ]);
        res.json({ items, total, page, pages: Math.ceil(total / limit) });
      } catch (e) { next(e); }
    },
    get: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const item = await model.findById(req.params.id);
        if (!item) return res.status(404).json({ error: "Not found" });
        res.json(item);
      } catch (e) { next(e); }
    },
    create: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = await prepare(req);
        const item = await model.create(body);
        res.status(201).json(item);
      } catch (e) { next(e); }
    },
    update: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = await prepare(req);
        const item = await model.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true });
        if (!item) return res.status(404).json({ error: "Not found" });
        res.json(item);
      } catch (e) { next(e); }
    },
    remove: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const item = await model.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ error: "Not found" });
        res.json({ ok: true });
      } catch (e) { next(e); }
    },
    // body: { ids: string[] } in the new order
    reorder: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ids: string[] = req.body.ids || [];
        await Promise.all(ids.map((id, i) => model.findByIdAndUpdate(id, { order: i })));
        res.json({ ok: true });
      } catch (e) { next(e); }
    },
  };
}
