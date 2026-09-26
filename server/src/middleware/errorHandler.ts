import type { Request, Response, NextFunction } from "express";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "Not found" });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Validation failed", details: err.errors });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "Duplicate value", details: err.keyValue });
  }
  // multer errors (file too large, unexpected field) and our fileFilter rejections
  if (err?.name === "MulterError") {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "File is too large" : err.message;
    return res.status(400).json({ error: msg });
  }
  if (typeof err?.message === "string" && /only .* are allowed/i.test(err.message)) {
    return res.status(400).json({ error: err.message });
  }
  const status = err?.status || err?.statusCode || 500;
  res.status(status).json({ error: err?.message || "Server error" });
}
