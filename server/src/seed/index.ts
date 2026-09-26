/**
 * Seeds the database with Anas Yakubu's portfolio content:
 *   - the first admin user (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)
 *   - design & settings (empty = use the website's built-in defaults)
 *   - header and footer menus
 *   - pages: Home, About, Work, Services, Writing, Contact, Book a call, Privacy
 *   - services, projects and three starter posts
 *
 * Safe to re-run: existing records are kept, only missing ones are added.
 *   cd server && npm run seed
 */
import bcrypt from "bcryptjs";
import type { Model } from "mongoose";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { AdminUser } from "../models/AdminUser.js";
import { ThemeSettings } from "../models/ThemeSettings.js";
import { NavItem } from "../models/NavItem.js";
import { Page } from "../models/Page.js";
import { Post, Project, Service } from "../models/Content.js";
import { SEED_PAGES, SEED_NAV, SEED_SERVICES, SEED_PROJECTS, SEED_POSTS } from "./siteContent.js";

async function seedAdmin() {
  const exists = await AdminUser.findOne({ email: env.seedAdminEmail.toLowerCase() });
  if (exists) { console.log("Admin user exists:", exists.email); return; }
  await AdminUser.create({ name: "Anas Yakubu", email: env.seedAdminEmail, passwordHash: await bcrypt.hash(env.seedAdminPassword, 12), role: "superadmin" });
  console.log(`Admin user created: ${env.seedAdminEmail} / ${env.seedAdminPassword}  (change this after first login)`);
}

async function seedBySlug(label: string, model: Model<any>, items: any[]) {
  let added = 0;
  for (const item of items) {
    if (await model.exists({ slug: item.slug })) continue;
    await model.create(item); added++;
  }
  console.log(`${label}: ${added ? `${added} added` : "already there"}`);
}

async function main() {
  await connectDB();
  await seedAdmin();
  if (!(await ThemeSettings.exists({ singleton: "theme" }))) await ThemeSettings.create({ singleton: "theme" });
  console.log("Design & settings ready");
  if (!(await NavItem.countDocuments())) { await NavItem.insertMany(SEED_NAV); console.log(`Menus: ${SEED_NAV.length} links added`); } else console.log("Menus: already there");
  const hasHome = await Page.exists({ isHome: true });
  await seedBySlug("Pages", Page, SEED_PAGES.filter((p) => !(p.isHome && hasHome)));
  await seedBySlug("Services", Service, SEED_SERVICES);
  await seedBySlug("Projects", Project, SEED_PROJECTS);
  await seedBySlug("Posts", Post, SEED_POSTS);
  console.log(`\nSeed complete in database "${env.mongoName}". Sign in at /admin`);
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });
