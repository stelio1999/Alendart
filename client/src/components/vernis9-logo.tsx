// client/src/components/vernis9-logo.tsx
import vernis9LogoPng from "@/assets/vernis9-logo.png";

interface Vernis9LogoProps {
  /** Cor de destaque (usada apenas no modo inline; ignorada quando há imagem). */
  accent?: string;
  /** Altura em píxeis. A largura é calculada pela proporção da imagem. */
  height?: number;
  /** Classe CSS adicional no elemento raiz. */
  className?: string;
  /** Mostrar o wordmark "vernis9.art" (só se aplica ao modo inline). */
  showWordmark?: boolean;
  /**
   * URL ou caminho de uma imagem externa (ex.: logo de um tenant, CDN, etc.).
   * Se fornecida, substitui o PNG local.
   */
  src?: string;
  /** Texto alternativo (acessibilidade). Default: "Vernis9". */
  alt?: string;
  /**
   * Forçar um modo específico:
   * - "image"  → sempre <img> (PNG local ou `src` externo)  ← DEFAULT
   * - "inline" → sempre SVG inline (wordmark vectorial)
   *
   * Se omitido, usa "image" (PNG local, ou `src` se fornecido).
   * Para forçar o SVG inline (ex.: em contextos onde o PNG não carrega),
   * passa `mode="inline"`.
   */
  mode?: "image" | "inline";
  /**
   * Proporção largura/altura da imagem (para calcular a largura quando
   * `height` é fornecido). Default: 260/60 (proporção do wordmark Vernis9).
   * Ajusta se o teu PNG tiver outra proporção.
   */
  aspectRatio?: number;
}

export function Vernis9Logo({
  accent = "#F97316",
  height = 32,
  className,
  showWordmark = true,
  src,
  alt = "Vernis9",
  mode,
  aspectRatio = 260 / 60,
}: Vernis9LogoProps) {
  // DEFAULT = "image". Só cai para "inline" se for EXPLICITAMENTE pedido.
  const effectiveMode: "image" | "inline" = mode ?? "image";

  // ─── Modo imagem (PNG local ou externa) ───────────────────────
  if (effectiveMode === "image") {
    const imageSrc = src ?? vernis9LogoPng;
    // Se o PNG local tiver a proporção default (260×60), calculamos a largura
    // para evitar layout shift. Para `src` externo, deixamos o browser inferir.
    const width = src ? undefined : Math.round(height * aspectRatio);

    return (
      <img
        src={imageSrc}
        alt={alt}
        height={height}
        width={width}
        className={className}
        data-testid="logo-image"
        loading="eager"
        decoding="async"
        // Fallback: se o PNG local falhar (raro), tenta o SVG se existir.
        // Se `src` externo falhar, cai para o PNG local.
        onError={(e) => {
          const img = e.currentTarget;
          if (src && img.src !== vernis9LogoPng) {
            img.src = vernis9LogoPng;
          }
        }}
      />
    );
  }

  // ─── Modo inline (SVG vectorial, wordmark "vernis9.art") ─────
  const viewBox = showWordmark ? "0 0 260 60" : "0 0 60 60";
  const inlineAspectRatio = showWordmark ? 260 / 60 : 1;
  const width = height * inlineAspectRatio;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={width}
      height={height}
      className={className}
      aria-label={alt}
      role="img"
      data-testid="logo-inline"
    >
      {/* Diamond frame — uses currentColor for light/dark mode */}
      <path
        d="M30 4 L56 30 L30 56 L4 30 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {/* V mark */}
      <path
        d="M17 18 L30 44 L43 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Accent dots at diamond vertices */}
      <circle cx="30" cy="4" r="2.2" fill={accent} />
      <circle cx="56" cy="30" r="2.2" fill={accent} />
      <circle cx="30" cy="56" r="2.2" fill={accent} />
      <circle cx="4" cy="30" r="2.2" fill={accent} />

      {showWordmark && (
        <>
          <text
            x="68"
            y="40"
            fontFamily="'Playfair Display', Georgia, serif"
            fontSize="34"
            fontWeight="400"
            letterSpacing="0.03em"
            fill="currentColor"
          >
            vernis9
          </text>
          <text
            x="200"
            y="40"
            fontFamily="'Playfair Display', Georgia, serif"
            fontSize="20"
            fontStyle="italic"
            letterSpacing="0.15em"
            fill={accent}
          >
            .art
          </text>
        </>
      )}
    </svg>
  );
}