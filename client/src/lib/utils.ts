import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(amount: string | number): string {
  return `${parseInt(String(amount)).toLocaleString("pt-MZ")} \u20AC`;
}

export const PRICE_ON_REQUEST_LABEL = "Preço sob consulta";

// Fonte única de verdade para renderizar o preço de uma obra: mostra
// "Preço sob consulta" quando a obra está marcada como POR (ou não tem preço numérico),
// caso contrário o valor formatado.
export function formatArtworkPrice(
  artwork: { price?: string | number | null; priceOnRequest?: boolean | null },
): string {
  if (artwork.priceOnRequest || artwork.price == null || String(artwork.price).trim() === "") {
    return PRICE_ON_REQUEST_LABEL;
  }
  return formatPrice(artwork.price);
}

export function truncateAtWord(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}\u2026`;
}