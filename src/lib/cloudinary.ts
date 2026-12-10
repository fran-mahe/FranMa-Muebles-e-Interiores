import { createHash } from "node:crypto";

export const UPLOAD_FOLDER = "tienda/productos";

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET ?? "";
  return { cloudName, apiKey, apiSecret, enabled: Boolean(cloudName && apiKey && apiSecret) };
}

export function signParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");
}

export function createUploadSignature(folder = UPLOAD_FOLDER, now = Date.now()) {
  const { cloudName, apiKey, apiSecret, enabled } = cloudinaryConfig();
  if (!enabled) return null;
  const timestamp = Math.floor(now / 1000);
  const signature = signParams({ folder, timestamp }, apiSecret);
  return { cloudName, apiKey, folder, timestamp, signature };
}
