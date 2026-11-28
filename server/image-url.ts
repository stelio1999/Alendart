// server/image-url.ts
//
// Normaliza qualquer valor de imagem vindo da BD para um URL absoluto:
//   - "avatars/xyz"              → https://res.cloudinary.com/<cloud>/image/upload/avatars/xyz
//   - "/uploads/avatars/x.webp"  → mantém (legado local)
//   - "https://..."              → mantém
//   - null/""                    → null
//
// Isto garante que o browser nunca recebe um public_id cru (que resolvia
// como path relativo ao host e dava 404).

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME ?? "";
const CLOUDINARY_BASE = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/`;

export function toImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("/uploads/") || value.startsWith("/")) return value; // legado local — não mexe
  // resto = public_id do Cloudinary
  return CLOUDINARY_BASE + value.replace(/^\/+/, "");
}