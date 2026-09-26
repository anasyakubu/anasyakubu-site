import type { Request, Response, NextFunction } from "express";
import { NavItem } from "../models/NavItem.js";

/** Public menus, grouped the way the website renders them. */
export async function publicNav(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await NavItem.find({ isVisible: true }).sort({ order: 1, createdAt: 1 }).lean();
    res.json({
      header: items.filter((i) => i.menu === "header"),
      footerUseful: items.filter((i) => i.menu === "footerUseful"),
      footerResources: items.filter((i) => i.menu === "footerResources"),
    });
  } catch (e) { next(e); }
}
