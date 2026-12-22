import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_URL_HOSTS = new Set(["res.cloudinary.com", "images.unsplash.com"]);

const UPLOAD_OPTIONS = {
  folder: "products",
  resource_type: "image",
  allowed_formats: ["jpg", "jpeg", "png", "webp", "gif", "avif"],
  transformation: [{ width: 1600, crop: "limit", quality: "auto", fetch_format: "auto" }],
};

function validateImageBuffer(mime, size) {
  if (!ALLOWED_MIME_TYPES.has((mime || "").toLowerCase())) {
    throw new Error(`Unsupported image type: ${mime || "unknown"}`);
  }
  if (size > MAX_FILE_BYTES) {
    throw new Error("Image exceeds maximum allowed size of 5MB");
  }
}

export const uploadImages = async (files) => {
  if (!Array.isArray(files)) files = [files];
  files = files.filter((f) => f && f !== "undefined" && f !== "");

  const uploadPromises = files.map(async (file) => {
    if (file instanceof File || typeof file?.arrayBuffer === "function") {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      validateImageBuffer(file.type, buffer.length);
      const base64 = buffer.toString("base64");
      const result = await cloudinary.uploader.upload(
        `data:${file.type};base64,${base64}`,
        UPLOAD_OPTIONS
      );
      return result.secure_url;
    }

    if (file?.buffer) {
      validateImageBuffer(file.mimetype, file.buffer.length);
      const base64 = file.buffer.toString("base64");
      const result = await cloudinary.uploader.upload(
        `data:${file.mimetype};base64,${base64}`,
        UPLOAD_OPTIONS
      );
      return result.secure_url;
    }

    if (typeof file === "string" && file.startsWith("https://")) {
      const parsed = new URL(file);
      if (ALLOWED_URL_HOSTS.has(parsed.hostname)) {
        return file;
      }
      throw new Error(`Image host not allowed: ${parsed.hostname}`);
    }

    return null;
  });

  const results = await Promise.all(uploadPromises);
  return results.filter((url) => url !== null);
};