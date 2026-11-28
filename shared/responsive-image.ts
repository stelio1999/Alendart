// shared/responsive-image.ts
import { cloudinaryUrl, isCloudinaryPublicId } from "./cloudinary-url";

export const WEBP_WIDTHS = [480, 960, 1440, 2400] as const;
export const JPEG_WIDTHS = [960, 2400] as const;

export const ARTWORK_SIZES = {
  hero: "100vw",
  card: "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw",
  detail: "(max-width: 1024px) 100vw, 80vw",
  thumbnail: "120px",
} as const;

export const BLOG_SIZES = {
  hero: "100vw",
  listFeatured: "(max-width: 768px) 100vw, 60vw",
  listCard: "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
} as const;

export interface ResponsivePictureSources {
  webpSrcSet: string;
  jpegSrcSet: string;
  fallbackSrc: string;
}

export type ArtworkPictureSources = ResponsivePictureSources;

export function getResponsivePictureSources(imageUrl: string): ResponsivePictureSources | null {
  if (!isCloudinaryPublicId(imageUrl)) return null;
  return {
    webpSrcSet: WEBP_WIDTHS
      .map((w) => `${cloudinaryUrl(imageUrl, { width: w, format: "webp" })} ${w}w`)
      .join(", "),
    jpegSrcSet: JPEG_WIDTHS
      .map((w) => `${cloudinaryUrl(imageUrl, { width: w, format: "jpeg" })} ${w}w`)
      .join(", "),
    fallbackSrc: cloudinaryUrl(imageUrl, { width: 960, format: "jpeg" }),
  };
}

export const getArtworkPictureSources = getResponsivePictureSources;

export function getArtworkTextureUrl(imageUrl: string, targetWidth: 960 | 1440 = 1440): string {
  if (!isCloudinaryPublicId(imageUrl)) return imageUrl;
  return cloudinaryUrl(imageUrl, { width: targetWidth, format: "webp" });
}