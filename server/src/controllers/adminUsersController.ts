import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { AdminUser } from "../models/AdminUser.js";
import type { AuthedRequest } from "../middleware/auth.js";

export async function listUsers(_req: Request, res: Response, next: NextFunction) {
  try { res.json(await AdminUser.find().select("-passwordHash").sort({ createdAt: 1 })); } catch (e) { next(e); }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required" });
    if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await AdminUser.create({ name, email, passwordHash, role: role === "superadmin" ? "superadmin" : "editor" });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive });
  } catch (e) { next(e); }
}

export async function updateUser(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const updates: any = {};
    const { name, role, isActive, password } = req.body || {};
    if (name !== undefined) updates.name = name;
    if (role !== undefined) updates.role = role === "superadmin" ? "superadmin" : "editor";
    if (isActive !== undefined) updates.isActive = !!isActive;
    if (password) {
      if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
      updates.passwordHash = await bcrypt.hash(password, 12);
    }
    if (req.user?.id === req.params.id && updates.isActive === false) {
      return res.status(400).json({ error: "You cannot deactivate your own account" });
    }
    const user = await AdminUser.findByIdAndUpdate(req.params.id, updates, { new: true }).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (e) { next(e); }
}
