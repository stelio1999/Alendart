import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

export interface UploadResult {
  publicId: string;
  secureUrl: string;
}

/**
 * Upload de um buffer para Cloudinary via upload_stream.
 * O callback do SDK é (error, result) — não inverter [citation:12].
 */
export function uploadImageBuffer(
  buffer: Buffer,
  folder: string,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          return reject(error ?? new Error("Cloudinary upload returned no result"));
        }
        resolve({
          publicId: result.public_id,
          secureUrl: result.secure_url,
        });
      },
    );
    uploadStream.end(buffer);
  });
}

/**
 * Constrói URL de transformação a partir de um publicId.
 * Usado pelo srcset em responsive-image.ts.
 */
export function cloudinaryUrl(
  publicId: string,
  options: { width: number; format?: "webp" | "jpeg" | "auto" },
): string {
  return cloudinary.url(publicId, {
    width: options.width,
    crop: "limit",
    quality: "auto",
    fetch_format: options.format === "auto" ? "auto" : (options.format ?? "auto"),
    secure: true,
  });
}

/**
 * Deteta se uma string é um publicId Cloudinary (não começa por /uploads/ nem http).
 * Linhas antigas da DB mantêm /uploads/... e continuam a funcionar como legado.
 */
export function isCloudinaryPublicId(value: string): boolean {
  return !value.startsWith("/uploads/") && !value.startsWith("http://") && !value.startsWith("https://");
}