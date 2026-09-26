import multer from "multer";

export const MEDIA_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/avif",
  "application/pdf", "video/mp4",
];

export const uploadMedia = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (MEDIA_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only jpg, png, webp, gif, avif, svg, pdf or mp4 files are allowed"));
  },
});
