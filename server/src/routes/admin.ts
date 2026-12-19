import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimiters.js";
import { uploadMedia as uploadMw } from "../middleware/upload.js";
import { login, me, logout } from "../controllers/authController.js";
import { crudFactory } from "../controllers/crudFactory.js";
import { NavItem } from "../models/NavItem.js";
import { ContactSubmission } from "../models/ContactSubmission.js";
import { Post, Project, Service } from "../models/Content.js";
import { Booking, Subscriber } from "../models/Inbox.js";
import { contentTransform } from "../controllers/contentController.js";
import { updateBooking, exportBookings, exportMessages, exportSubscribers } from "../controllers/inboxController.js";
import { overview, visits, exportVisits, dashboard, counts } from "../controllers/analyticsController.js";
import { listPages, getPage, createPage, updatePage, deletePage, reorderPages, duplicatePage } from "../controllers/pagesController.js";
import { getTheme, updateTheme } from "../controllers/themeController.js";
import { listMedia, uploadMedia, updateMedia, deleteMedia } from "../controllers/mediaController.js";
import { listProviders, createProvider, updateProvider, activateProvider, deactivateAll, testProvider, deleteProvider } from "../controllers/storageController.js";
import { listUsers, createUser, updateUser } from "../controllers/adminUsersController.js";
import { rebuildOnWrite, rebuildConfigured, triggerRebuild } from "../services/siteRebuild.js";

const r = Router();

r.post("/auth/login", loginLimiter, login);
r.post("/auth/logout", logout);
r.get("/auth/me", requireAuth, me);

r.use(requireAuth);

r.get("/dashboard", dashboard);
r.get("/counts", counts);
r.get("/analytics", overview);
r.get("/analytics/visits", visits);
r.get("/analytics/export.csv", exportVisits);

function mount(path: string, ctrl: ReturnType<typeof crudFactory>) {
  r.get(path, ctrl.list);
  r.get(`${path}/:id`, ctrl.get);
  r.post(path, ctrl.create);
  r.patch(`${path}/reorder`, ctrl.reorder);
  r.patch(`${path}/:id`, ctrl.update);
  r.delete(`${path}/:id`, ctrl.remove);
}

// Public content changes rebuild the prerendered site (when SITE_REBUILD_HOOK_URLS is set).
for (const p of ["/nav", "/posts", "/projects", "/services", "/pages", "/theme"]) r.use(p, rebuildOnWrite);
r.get("/site/rebuild", (_req, res) => res.json({ configured: rebuildConfigured() }));
r.post("/site/rebuild", async (_req, res, next) => {
  try {
    if (!rebuildConfigured()) return res.status(400).json({ error: "Set SITE_REBUILD_HOOK_URLS on the server to rebuild the site from here." });
    res.json(await triggerRebuild("manual"));
  } catch (e) { next(e); }
});

mount("/nav", crudFactory(NavItem, { searchFields: ["label"] }));
// Content collections
mount("/posts", crudFactory(Post, { transform: contentTransform("posts", Post), searchFields: ["title", "category", "excerpt"], sort: { createdAt: -1 }, readonly: ["views"] }));
mount("/projects", crudFactory(Project, { transform: contentTransform("projects", Project), searchFields: ["title", "client", "industry"] }));
mount("/services", crudFactory(Service, { transform: contentTransform("services", Service), searchFields: ["title", "summary"] }));

// Inbox — export routes first so ":id" doesn't catch them
r.get("/bookings/export.csv", exportBookings);
r.get("/messages/export.csv", exportMessages);
r.get("/subscribers/export.csv", exportSubscribers);
const bookingsCtrl = crudFactory(Booking, { sort: { date: -1, time: -1 }, searchFields: ["name", "email", "reference", "company", "typeLabel"] });
r.get("/bookings", bookingsCtrl.list);
r.get("/bookings/:id", bookingsCtrl.get);
r.patch("/bookings/:id", updateBooking);
r.delete("/bookings/:id", bookingsCtrl.remove);
const messagesCtrl = crudFactory(ContactSubmission, { sort: { createdAt: -1 }, searchFields: ["name", "email", "subject", "company", "message"], transform: (b) => ({ ...(["new", "read", "responded"].includes(b.status) ? { status: b.status } : {}) }) });
r.get("/messages", messagesCtrl.list);
r.get("/messages/:id", messagesCtrl.get);
r.patch("/messages/:id", messagesCtrl.update);
r.delete("/messages/:id", messagesCtrl.remove);
const subsCtrl = crudFactory(Subscriber, { sort: { createdAt: -1 }, searchFields: ["email"], transform: (b) => ({ ...(["active", "unsubscribed"].includes(b.status) ? { status: b.status } : {}) }) });
r.get("/subscribers", subsCtrl.list);
r.patch("/subscribers/:id", subsCtrl.update);
r.delete("/subscribers/:id", subsCtrl.remove);

// Pages & their sections
r.get("/pages", listPages);
r.post("/pages", createPage);
r.patch("/pages/reorder", reorderPages);
r.get("/pages/:id", getPage);
r.patch("/pages/:id", updatePage);
r.delete("/pages/:id", deletePage);
r.post("/pages/:id/duplicate", duplicatePage);

// Media
r.get("/media", listMedia);
r.post("/media", uploadMw.array("files", 20), uploadMedia);
r.patch("/media/:id", updateMedia);
r.delete("/media/:id", deleteMedia);

// Theme
r.get("/theme", getTheme);
r.patch("/theme", updateTheme);

// Storage providers (superadmin — these hold credentials)
r.get("/storage", requireRole("superadmin"), listProviders);
r.post("/storage", requireRole("superadmin"), createProvider);
r.post("/storage/deactivate-all", requireRole("superadmin"), deactivateAll);
r.post("/storage/:id/test", requireRole("superadmin"), testProvider);
r.post("/storage/:id/activate", requireRole("superadmin"), activateProvider);
r.patch("/storage/:id", requireRole("superadmin"), updateProvider);
r.delete("/storage/:id", requireRole("superadmin"), deleteProvider);

// Admin users
r.get("/users", requireRole("superadmin"), listUsers);
r.post("/users", requireRole("superadmin"), createUser);
r.patch("/users/:id", requireRole("superadmin"), updateUser);

export default r;
