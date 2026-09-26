import rateLimit from "express-rate-limit";

const opts = { standardHeaders: true, legacyHeaders: false, message: { error: "Too many requests — please try again in a few minutes." } } as const;
export const contactLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, ...opts });
export const bookingLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 8, ...opts });
export const subscribeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, ...opts });
export const trackLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, ...opts });
export const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, ...opts });
