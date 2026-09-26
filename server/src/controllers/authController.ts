import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { AdminUser } from "../models/AdminUser.js";
import { COOKIE_NAME, signToken, type AuthedRequest } from "../middleware/auth.js";
import { env } from "../config/env.js";

// SameSite=None requires Secure, otherwise browsers drop the cookie.
const sameSite = env.cookie.sameSite;
const secure = sameSite === "none" ? true : env.cookie.secure;
const cookieOpts = {
  httpOnly: true,
  sameSite,
  secure,
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const user = await AdminUser.findOne({ email: String(email).toLowerCase() });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = signToken({ id: user.id, role: user.role });
    res.cookie(COOKIE_NAME, token, cookieOpts);
    // Also return the token in the body: when the panel and API are on
    // different sites and the browser blocks third-party cookies, the client
    // falls back to sending this as an Authorization: Bearer header.
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (e) { next(e); }
}

export async function me(req: AuthedRequest, res: Response) {
  res.json(req.user);
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite, secure, path: "/" });
  res.json({ ok: true });
}
