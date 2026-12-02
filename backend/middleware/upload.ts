import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response, NextFunction, RequestHandler } from "express";

// Images are saved in backend/uploads and served at /uploads/<filename>
export const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const extensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + extensions[file.mimetype]);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB per image
  fileFilter: (req, file, cb) => {
    if (extensions[file.mimetype]) cb(null, true);
    else cb(new Error("Only JPG, PNG or WebP images are allowed"));
  },
});

// Wrapper so upload errors come back as JSON instead of an HTML error page
const withJsonErrors = (handler: RequestHandler) => (req: Request, res: Response, next: NextFunction) => {
  handler(req, res, (err?: unknown) => {
    if (err) {
      const message =
        err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE"
          ? "Each image must be 2 MB or smaller"
          : err instanceof Error
            ? err.message
            : "Upload failed";
      return res.status(400).json({ success: false, message });
    }
    next();
  });
};

// The restaurant form sends: logo (1), coverImage (1), gallery (up to 5)
export const restaurantUpload = withJsonErrors(
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
    { name: "gallery", maxCount: 5 },
  ])
);

// The menu item form sends one image called "image"
export const menuItemUpload = withJsonErrors(upload.single("image"));

/** Public URL of a saved file, e.g. http://localhost:5001/uploads/123.jpg */
export const fileUrl = (req: Request, filename: string) =>
  `${req.protocol}://${req.get("host")}/uploads/${filename}`;

/** Deletes uploaded files again (used when validation fails after the upload). */
export function removeUploaded(files: Express.Multer.File[] | Record<string, Express.Multer.File[]> | undefined) {
  if (!files) return;
  const list = Array.isArray(files) ? files : Object.values(files).flat();
  for (const file of list) fs.unlink(file.path, () => {});
}

/** Deletes a previously saved image (only files we stored; ignores external urls like picsum). */
export function removeStoredImage(url?: string | null) {
  if (!url || !url.includes("/uploads/")) return;
  const filename = path.basename(url.split("?")[0]);
  fs.unlink(path.join(uploadDir, filename), () => {});
}