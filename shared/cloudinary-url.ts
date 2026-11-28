// shared/cloudinary-url.ts
//
// Importado pelo cliente (browser/Vite) E pelo servidor (Node/tsx).
// `process` e `import.meta.env` NÃO existem em ambos os lados, por isso
// cada um é acedido com guardas explícitas em vez de `??`, que avalia o
// lado direito mesmo quando o esquerdo é undefined.

const CLOUD_NAME: string = (() => {
  // Browser (Vite): import.meta.env está definido e é injetado no build.
  try {
    if (typeof import.meta !== "undefined" && import.meta.env?.VITE_CLOUDINARY_CLOUD_NAME) {
      return import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    }
  } catch {
    // import.meta não disponível (CJS/tsx) — cai para process.env
  }

  // Node (servidor): process.env existe.
  if (typeof process !== "undefined" && process.env?.CLOUDINARY_CLOUD_NAME) {
    return process.env.CLOUDINARY_CLOUD_NAME;
  }

  return "";
})();

export function isCloudinaryPublicId(value: string): boolean {
  return !value.startsWith("/uploads/") && !value.startsWith("http");
}

export function cloudinaryUrl(
  publicId: string,
  opts: { width: number; format?: "webp" | "jpeg" | "auto"; height?: number; crop?: "limit" | "fill" },
): string {
  const f = opts.format === "webp" ? "f_webp" : opts.format === "jpeg" ? "f_jpg" : "f_auto";
  const crop = opts.crop ?? "limit";
  const h = opts.height ? `,h_${opts.height}` : "";
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/c_${crop},w_${opts.width}${h},q_auto,${f}/${publicId}`;
}