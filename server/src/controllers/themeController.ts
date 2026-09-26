import type { Request, Response, NextFunction } from "express";
import { ThemeSettings, THEME_KEYS } from "../models/ThemeSettings.js";
import { stripOperators } from "../utils/misc.js";

export async function getTheme(_req: Request, res: Response, next: NextFunction) {
  try {
    let theme = await ThemeSettings.findOne({ singleton: "theme" });
    if (!theme) theme = await ThemeSettings.create({ singleton: "theme" });
    res.json(theme);
  } catch (e) { next(e); }
}

export async function updateTheme(req: Request, res: Response, next: NextFunction) {
  try {
    const body: Record<string, unknown> = {};
    req.body = stripOperators(req.body);
    for (const k of THEME_KEYS) if (req.body?.[k] !== undefined) body[k] = req.body[k];
    const theme = await ThemeSettings.findOneAndUpdate({ singleton: "theme" }, { $set: body }, { new: true, upsert: true, runValidators: true });
    res.json(theme);
  } catch (e) { next(e); }
}
