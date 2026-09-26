import { Router } from "express";
import { getTheme } from "../controllers/themeController.js";
import { publicNav } from "../controllers/navController.js";
import { publicPage, publicPages } from "../controllers/pagesController.js";
import { publicList, publicEntry, publicPosts, publicPost, sitemap } from "../controllers/contentController.js";
import { githubActivity } from "../controllers/githubController.js";
import { submitMessage, bookingSlots, createBooking, subscribe } from "../controllers/inboxController.js";
import { track, ping } from "../controllers/analyticsController.js";
import { contactLimiter, bookingLimiter, subscribeLimiter, trackLimiter } from "../middleware/rateLimiters.js";

const r = Router();

r.get("/theme", getTheme);
r.get("/nav", publicNav);
r.get("/pages", publicPages);
r.get("/pages/:slug", publicPage);

for (const k of ["services", "projects"] as const) {
  r.get(`/${k}`, publicList(k));
  r.get(`/${k}/:slug`, publicEntry(k));
}
r.get("/github/:user", githubActivity);
r.get("/posts", publicPosts);
r.get("/posts/:slug", publicPost);
r.get("/sitemap.xml", sitemap);

r.post("/contact", contactLimiter, submitMessage);
r.get("/bookings/slots", bookingSlots);
r.post("/bookings", bookingLimiter, createBooking);
r.post("/subscribe", subscribeLimiter, subscribe);
r.post("/track", trackLimiter, track);
r.post("/track/ping", trackLimiter, ping);

export default r;
