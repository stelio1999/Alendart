import { createHash } from "crypto";
import { storage } from "./storage";
import { FAQS } from "../shared/faqs";
import { ARTWORK_SIZES, getResponsivePictureSources } from "../shared/responsive-image";

const SITE_URL = process.env.SITE_URL || "https://alendart.onrender.com";
const PRODUCTION_URL = "https://alendart.onrender.com";
const isProduction = SITE_URL === PRODUCTION_URL;
const DEFAULT_TITLE = "AlenDart— Galeria de Arte Virtual e Mercado";
const DEFAULT_DESCRIPTION =
  "Viva a arte como nunca antes. Explore a nossa galeria virtual 3D imersiva, descubra obras impressionantes de artistas talentosos e participe em leilões exclusivos.";
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;

// Branded OG card URL — points at the dynamic /og/<type>/<id>.jpg
// endpoint (#577). Path is deliberately not under /api/: Facebook's
// scraper silently skips og:image URLs under that prefix (#593). Static-
// route OG images are intentionally NOT routed through this helper: per
// the issue, only items shared via the in-app share button (artwork /
// blog / exhibition / artist) get the branded card. The website's
// general OG (`/`, `/store`, etc.) keeps DEFAULT_OG_IMAGE.
function ogCardUrl(
  type: "artwork" | "blog" | "exhibition" | "artist" | "auction",
  id: string,
  bustParts: Array<string | null | undefined>,
): string {
  const v = createHash("sha1")
    .update(bustParts.filter(Boolean).join("|"))
    .digest("base64url")
    .slice(0, 8);
  return `${SITE_URL}/og/${type}/${encodeURIComponent(id)}.jpg?v=${v}`;
}

interface MetaTags {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogType: string;
  ogUrl: string;
  ogImage: string;
  jsonLd: Record<string, unknown>[];
  lcpImagePreload?: string;
  notFound?: boolean;
}

// App routes that exist and must return 200 but don't carry custom SEO meta
// (STATIC_ROUTES below) — authenticated app surfaces (dashboard, admin),
// auth pages, and one-off campaign pages, not public content pages. Mirrors
// client/src/App.tsx's <Route> list; keep the two in sync when adding a
// page there that has no entry in STATIC_ROUTES. (#508)
const KNOWN_NON_SEO_ROUTES = new Set<string>([
  "/dashboard",
  "/curator",
  "/admin",
  "/auth",
  "/auth/set-password",
  "/koningsdag",
]);

// In-memory cache for the home-page LCP candidate. Refreshed on a TTL because
// `/` is the most-hit URL and we don't want to query the DB on every request.
// 30s is short enough that hero changes (admin tagging "#featured") propagate
// quickly, long enough to absorb spike traffic. (#560)
const HOME_HERO_TTL_MS = 30_000;
let homeHeroCache: { value: string | null; expiresAt: number } | null = null;

async function getHomeHeroPreloadPath(): Promise<string | null> {
  const now = Date.now();
  if (homeHeroCache && homeHeroCache.expiresAt > now) {
    return homeHeroCache.value;
  }
  try {
    const slide0 = await storage.getHomeHeroSlide0();
    const value = slide0 ? slide0.imageUrl : null;
    homeHeroCache = { value, expiresAt: now + HOME_HERO_TTL_MS };
    return value;
  } catch {
    return null;
  }
}

export function __resetHomeHeroCache(): void {
  homeHeroCache = null;
}

const STATIC_ROUTES: Record<string, Pick<MetaTags, "title" | "ogType"> & { description?: string }> = {
  "/": { title: DEFAULT_TITLE, ogType: "website" },
  "/gallery": {
    title: "Galeria Virtual 3D — Alem Dart",
    ogType: "website",
    description:
      "Caminhe pelo museu 3D imersivo do Alem Dart. Entre nas salas de cada artista e explore obras curadas num espaço de galeria virtual.",
  },
  "/exhibitions": {
    title: "Exposições — Alem Dart",
    ogType: "website",
    description:
      "Exposições curadas noAlem Dart — colecções temáticas com artistas internacionais. Descubra o que está em cartaz e o que vem a seguir.",
  },
  "/store": {
    title: "Loja de Arte — Alem Dart",
    ogType: "website",
    description:
      "Compre obras originais directamente ao artista no Alem Dart. Pinturas, gravuras, escultura e mais — preços justos, sem intermediário de galeria.",
  },
  "/auctions": {
    title: "Leilões — Alem Dart",
    ogType: "website",
    description:
      "Licitе obras exclusivas no Alem Dart. Leilões ao vivo de pinturas, escultura e edições limitadas de artistas emergentes e consagrados.",
  },
  "/artists": {
    title: "Artistas — Alem Dart",
    ogType: "website",
    description:
      "Descubra artistas no Alem Dart. Navegue por perfis, veja portfólios e entre na sala de exposição 3D de cada artista.",
  },
  "/blog": {
    title: "Blog — Alem Dart",
    ogType: "website",
    description:
      "Histórias, entrevistas e reflexões da comunidade Alem Dart. Leia sobre os artistas, as obras e o mundo por trás delas.",
  },
  "/changelog": {
    title: "Registo de Alterações — Alem Dart",
    ogType: "website",
    description:
      "O que há de novo noAlem Dart — notas de lançamento com funcionalidades, melhorias e correcções publicadas na plataforma.",
  },
  "/privacy": {
    title: "Política de Privacidade — Alem Dart",
    ogType: "website",
    description:
      "Política de privacidade doAlem Dart — como recolhemos, usamos e protegemos os seus dados pessoais, e os seus direitos como utilizador.",
  },
  "/terms": {
    title: "Termos de Serviço — Alem Dart",
    ogType: "website",
    description:
      "Termos de serviço doAlem Dart — as regras para usar a plataforma como visitante, comprador ou artista.",
  },
};

const STATIC_ROUTE_NAMES: Record<string, string> = {
  "/": "Início",
  "/gallery": "Galeria Virtual 3D",
  "/exhibitions": "Exposições",
  "/store": "Loja de Arte",
  "/auctions": "Leilões",
  "/artists": "Artistas",
  "/blog": "Blog",
  "/changelog": "Registo de Alterações",
  "/privacy": "Política de Privacidade",
  "/terms": "Termos de Serviço",
};

function breadcrumb(...items: { name: string; url?: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}

// Stable @id so other JSON-LD blocks (e.g. Person.worksFor on an artist page)
// can cross-reference this entity without re-emitting it.
const ORGANIZATION_LD_ID = `${SITE_URL}/#organization`;

function organizationLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_LD_ID,
    name: "Vernis9",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/favicon.svg`,
    description: "Galeria de arte virtual e mercado",
  };
}

function websiteLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Vernis9",
    url: `${SITE_URL}/`,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/store?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

function faqPageLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/** Strip query string and hash, normalize trailing slash */
function normalizePath(url: string): string {
  const path = url.split("?")[0].split("#")[0];
  return path === "/" ? "/" : path.replace(/\/+$/, "");
}

function extractArtworkQuery(url: string): string | null {
  const qIdx = url.indexOf("?");
  if (qIdx < 0) return null;
  const queryPart = url.slice(qIdx + 1).split("#")[0];
  const params = new URLSearchParams(queryPart);
  const slug = params.get("artwork");
  return slug && slug.length > 0 ? slug : null;
}

function buildArtworkMetaFrom(artwork: {
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string;
  price: string | number | null;
  medium: string;
  year: number | null;
  category: string | null;
  isForSale: boolean | null;
  artist: { name: string; slug: string; avatarUrl: string | null };
}): MetaTags {
  const rawDescription = artwork.description || `${artwork.title} de ${artwork.artist.name} no Alem Dart.`;
  const description = rawDescription.slice(0, 160);
  const image = toAbsoluteUrl(artwork.imageUrl);
  const artworkUrl = `${SITE_URL}/artworks/${artwork.slug}`;
  const title = `${artwork.title} de ${artwork.artist.name} — Alem Dart`;
  const priceNumber = Number(artwork.price);
  const hasValidPrice = Number.isFinite(priceNumber) && priceNumber > 0;
  const visualArtworkLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: artwork.title,
    url: artworkUrl,
    image,
    description,
    creator: {
      "@type": "Person",
      name: artwork.artist.name,
      url: `${SITE_URL}/artists/${artwork.artist.slug}`,
      ...(artwork.artist.avatarUrl ? { image: toAbsoluteUrl(artwork.artist.avatarUrl) } : {}),
    },
    artMedium: artwork.medium,
    ...(artwork.year ? { dateCreated: String(artwork.year) } : {}),
    ...(artwork.category ? { genre: artwork.category } : {}),
    ...(artwork.isForSale && hasValidPrice
      ? {
          offers: {
            "@type": "Offer",
            price: priceNumber.toFixed(2),
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            url: artworkUrl,
          },
        }
      : {}),
  };
  return {
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: "article",
    ogUrl: artworkUrl,
    ogImage: ogCardUrl("artwork", artwork.slug, [
      artwork.title,
      artwork.artist.name,
      artwork.imageUrl,
    ]),
    jsonLd: [
      visualArtworkLd,
      breadcrumb(
        { name: "Início", url: `${SITE_URL}/` },
        { name: "Artistas", url: `${SITE_URL}/artists` },
        { name: artwork.artist.name, url: `${SITE_URL}/artists/${artwork.artist.slug}` },
        { name: artwork.title },
      ),
    ],
  };
}

async function resolveMetaTags(url: string): Promise<MetaTags> {
  const path = normalizePath(url);
  let dynamicRouteErrored = false;

  const artworkQuerySlug = extractArtworkQuery(url);
  if (artworkQuerySlug) {
    try {
      const artwork = await storage.getPublishedArtworkBySlug(artworkQuerySlug);
      if (artwork) {
        return buildArtworkMetaFrom(artwork);
      }
    } catch {
      // fall through to path-based resolution
    }
  }

  const staticRoute = STATIC_ROUTES[path];
  if (staticRoute) {
    const jsonLd: Record<string, unknown>[] = [];
    if (path === "/") {
      jsonLd.push(organizationLd());
      jsonLd.push(websiteLd());
      jsonLd.push(faqPageLd());
      jsonLd.push(breadcrumb({ name: "Início", url: `${SITE_URL}/` }));
    } else {
      const name = STATIC_ROUTE_NAMES[path] || staticRoute.title;
      jsonLd.push(breadcrumb(
        { name: "Início", url: `${SITE_URL}/` },
        { name },
      ));
    }
    const description = staticRoute.description ?? DEFAULT_DESCRIPTION;
    const lcpImagePreload =
      path === "/" ? (await getHomeHeroPreloadPath()) ?? undefined : undefined;
    return {
      title: staticRoute.title,
      description,
      ogTitle: staticRoute.title,
      ogDescription: description,
      ogType: staticRoute.ogType,
      ogUrl: `${SITE_URL}${path === "/" ? "/" : path}`,
      ogImage: DEFAULT_OG_IMAGE,
      jsonLd,
      lcpImagePreload,
    };
  }

  // Dynamic: /artists/:slug
  const artistMatch = path.match(/^\/artists\/([^/]+)$/);
  if (artistMatch) {
    try {
      const artist = await storage.getArtistBySlug(artistMatch[1]);
      if (artist) {
        const description = artist.bio
          ? artist.bio.slice(0, 160)
          : `Explore as obras de ${artist.name} no Alem Dart.`;
        const artistUrl = `${SITE_URL}/artists/${artist.slug}`;
        const sameAs = extractSameAs(artist.socialLinks);
        const personLd: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "Person",
          name: artist.name,
          url: artistUrl,
          description: artist.bio || undefined,
          jobTitle: "Artista",
          worksFor: { "@id": ORGANIZATION_LD_ID },
          ...(artist.avatarUrl ? { image: toAbsoluteUrl(artist.avatarUrl) } : {}),
          ...(artist.country ? { nationality: artist.country } : {}),
          ...(artist.specialization ? { knowsAbout: artist.specialization } : {}),
          ...(sameAs.length ? { sameAs } : {}),
        };
        return {
          title: `${artist.name} — Alem Dart`,
          description,
          ogTitle: `${artist.name} — Alem Dart`,
          ogDescription: description,
          ogType: "profile",
          ogUrl: artistUrl,
          ogImage: ogCardUrl("artist", artist.slug, [
            artist.name,
            artist.specialization,
            artist.avatarUrl,
          ]),
          jsonLd: [
            personLd,
            breadcrumb(
              { name: "Início", url: `${SITE_URL}/` },
              { name: "Artistas", url: `${SITE_URL}/artists` },
              { name: artist.name },
            ),
          ],
        };
      }
    } catch {
      dynamicRouteErrored = true;
    }
  }

  // Dynamic: /artworks/:slug
  const artworkMatch = path.match(/^\/artworks\/([^/]+)$/);
  if (artworkMatch) {
    try {
      const artwork = await storage.getPublishedArtworkBySlug(artworkMatch[1]);
      if (artwork) {
        return buildArtworkMetaFrom(artwork);
      }
    } catch {
      dynamicRouteErrored = true;
    }
  }

  // Dynamic: /curator-gallery/:id
  const curatorGalleryMatch = path.match(/^\/curator-gallery\/([^/]+)$/);
  if (curatorGalleryMatch) {
    try {
      const gallery = await storage.getCuratorGallery(curatorGalleryMatch[1]);
      if (gallery && gallery.isPublished) {
        const curatorName =
          [gallery.curator.firstName, gallery.curator.lastName].filter(Boolean).join(" ") ||
          "Curador";
        const rawDescription =
          gallery.description ||
          `Exposição curada por ${curatorName} noAlem Dart — ${gallery.artworks.length} obras.`;
        const description = rawDescription.slice(0, 160);
        const heroImage = gallery.artworks[0]?.imageUrl;
        const image = heroImage ? toAbsoluteUrl(heroImage) : DEFAULT_OG_IMAGE;
        const galleryUrl = `${SITE_URL}/curator-gallery/${gallery.id}`;
        const title = `${gallery.name} — Exposição Alem Dart`;
        const eventLd: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "ExhibitionEvent",
          name: gallery.name,
          url: galleryUrl,
          description,
          image,
          ...(gallery.startDate ? { startDate: new Date(gallery.startDate).toISOString() } : {}),
          ...(gallery.endDate ? { endDate: new Date(gallery.endDate).toISOString() } : {}),
          eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
          eventStatus: "https://schema.org/EventScheduled",
          location: {
            "@type": "VirtualLocation",
            url: galleryUrl,
          },
          organizer: {
            "@type": "Person",
            name: curatorName,
          },
        };
        return {
          title,
          description,
          ogTitle: title,
          ogDescription: description,
          ogType: "article",
          ogUrl: galleryUrl,
          ogImage: ogCardUrl("exhibition", gallery.id, [
            gallery.name,
            curatorName,
            heroImage,
          ]),
          jsonLd: [
            eventLd,
            breadcrumb(
              { name: "Início", url: `${SITE_URL}/` },
              { name: "Exposições", url: `${SITE_URL}/exhibitions` },
              { name: gallery.name },
            ),
          ],
        };
      }
    } catch {
      dynamicRouteErrored = true;
    }
  }

  // Dynamic: /exhibitions/:slug
  const exhibitionSlugMatch = path.match(/^\/exhibitions\/([^/]+)$/);
  if (exhibitionSlugMatch) {
    try {
      const gallery = await storage.getCuratorGalleryBySlug(exhibitionSlugMatch[1]);
      if (gallery && gallery.isPublished) {
        const curatorName =
          [gallery.curator.firstName, gallery.curator.lastName].filter(Boolean).join(" ") ||
          "Curador";
        const rawDescription =
          gallery.description ||
          `Exposição curada por ${curatorName} noAlem Dart — ${gallery.artworks.length} obras.`;
        const description = rawDescription.slice(0, 160);
        const heroImage = gallery.artworks[0]?.imageUrl;
        const image = heroImage ? toAbsoluteUrl(heroImage) : DEFAULT_OG_IMAGE;
        const galleryUrl = `${SITE_URL}/exhibitions/${gallery.slug}`;
        const title = `${gallery.name} — Exposição Alem Dart`;
        const eventLd: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "Event",
          name: gallery.name,
          url: galleryUrl,
          description,
          image,
          ...(gallery.startDate ? { startDate: new Date(gallery.startDate).toISOString() } : {}),
          ...(gallery.endDate ? { endDate: new Date(gallery.endDate).toISOString() } : {}),
          eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
          eventStatus: "https://schema.org/EventScheduled",
          location: {
            "@type": "VirtualLocation",
            url: galleryUrl,
          },
          organizer: {
            "@type": "Organization",
            name: "Vernis9",
            url: `${SITE_URL}/`,
          },
        };
        return {
          title,
          description,
          ogTitle: title,
          ogDescription: description,
          ogType: "article",
          ogUrl: galleryUrl,
          ogImage: ogCardUrl("exhibition", gallery.id, [
            gallery.name,
            curatorName,
            heroImage,
          ]),
          jsonLd: [
            eventLd,
            breadcrumb(
              { name: "Início", url: `${SITE_URL}/` },
              { name: "Exposições", url: `${SITE_URL}/exhibitions` },
              { name: gallery.name },
            ),
          ],
        };
      }
    } catch {
      dynamicRouteErrored = true;
    }
  }

  // Dynamic: /auctions/:slug
  const auctionMatch = path.match(/^\/auctions\/([^/]+)$/);
  if (auctionMatch) {
    try {
      const auction = await storage.getAuctionBySlug(auctionMatch[1]);
      if (auction) {
        const artwork = auction.artwork;
        const rawDescription =
          artwork.description ||
          `Licite "${artwork.title}" de ${artwork.artist.name} — leilão ao vivo no Alem Dart.`;
        const description = rawDescription.slice(0, 160);
        const image = toAbsoluteUrl(artwork.imageUrl);
        const auctionUrl = `${SITE_URL}/auctions/${auction.slug}`;
        const title = `${artwork.title} — Leilão ao Vivo — Alem Dart`;
        const currentBidNumber = Number(auction.currentBid ?? auction.startingPrice);
        const hasValidBid = Number.isFinite(currentBidNumber) && currentBidNumber > 0;
        const now = new Date();
        const hasEnded = now > new Date(auction.endTime);
        const eventLd: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "Event",
          name: `${artwork.title} — Leilão ao Vivo`,
          url: auctionUrl,
          description,
          image,
          startDate: new Date(auction.startTime).toISOString(),
          endDate: new Date(auction.endTime).toISOString(),
          eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
          eventStatus: "https://schema.org/EventScheduled",
          location: {
            "@type": "VirtualLocation",
            url: auctionUrl,
          },
          organizer: {
            "@type": "Organization",
            name: "Vernis9",
            url: `${SITE_URL}/`,
          },
          ...(hasValidBid
            ? {
                offers: {
                  "@type": "Offer",
                  url: auctionUrl,
                  priceCurrency: "EUR",
                  price: currentBidNumber.toFixed(2),
                  availability: hasEnded
                    ? "https://schema.org/SoldOut"
                    : "https://schema.org/InStock",
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    priceCurrency: "EUR",
                    price: currentBidNumber.toFixed(2),
                    name: "Licitação mais alta actual",
                  },
                },
              }
            : {}),
        };
        return {
          title,
          description,
          ogTitle: title,
          ogDescription: description,
          ogType: "article",
          ogUrl: auctionUrl,
          ogImage: ogCardUrl("auction", auction.slug, [
            artwork.title,
            artwork.artist.name,
            artwork.imageUrl,
          ]),
          jsonLd: [
            eventLd,
            breadcrumb(
              { name: "Início", url: `${SITE_URL}/` },
              { name: "Leilões", url: `${SITE_URL}/auctions` },
              { name: artwork.title },
            ),
          ],
        };
      }
    } catch {
      dynamicRouteErrored = true;
    }
  }

  // Dynamic: /blog/:id
  const blogMatch = path.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    try {
      const post = await storage.getBlogPost(blogMatch[1]);
      if (post) {
        const description = post.excerpt
          ? post.excerpt.slice(0, 160)
          : post.content.slice(0, 160);
        const postUrl = `${SITE_URL}/blog/${post.id}`;
        const blogPostingLd: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description,
          url: postUrl,
          datePublished: post.createdAt,
          dateModified: post.updatedAt,
          author: {
            "@type": "Person",
            name: post.artist.name,
            ...(post.artist.avatarUrl ? { image: toAbsoluteUrl(post.artist.avatarUrl) } : {}),
          },
          publisher: {
            "@type": "Organization",
            name: "Vernis9",
            logo: { "@type": "ImageObject", url: `${SITE_URL}/favicon.svg` },
          },
          ...(post.coverImageUrl ? { image: toAbsoluteUrl(post.coverImageUrl) } : {}),
        };
                return {
          title: `${post.title} — Blog Alem Dart`,
          description,
          ogTitle: `${post.title} — Blog Alem Dart`,
          ogDescription: description,
          ogType: "article",
          ogUrl: postUrl,
          ogImage: ogCardUrl("blog", post.id, [
            post.title,
            post.artist?.name,
            post.coverImageUrl,
          ]),
          jsonLd: [
            blogPostingLd,
            breadcrumb(
              { name: "Início", url: `${SITE_URL}/` },
              { name: "Blog", url: `${SITE_URL}/blog` },
              { name: post.title },
            ),
          ],
        };
      }
    } catch {
      // fall through to defaults; unknown, not confirmed-absent (see flag above)
      dynamicRouteErrored = true;
    }
  }

  // Fallback: path matched no static route, no dynamic pattern resolved to
  // a real entity, and it isn't one of the no-custom-meta app routes above.
  // That's a genuine 404 — unless a DB error is why nothing resolved, in
  // which case we don't actually know and shouldn't claim otherwise (#508).
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    ogTitle: DEFAULT_TITLE,
    ogDescription: DEFAULT_DESCRIPTION,
    ogType: "website",
    ogUrl: `${SITE_URL}${path}`,
    ogImage: DEFAULT_OG_IMAGE,
    jsonLd: [breadcrumb({ name: "Início", url: `${SITE_URL}/` })],
    notFound: !KNOWN_NON_SEO_ROUTES.has(path) && !dynamicRouteErrored,
  };
}

export function injectMetaTags(html: string, meta: MetaTags): string {
  const jsonLdScripts = meta.jsonLd
    .map((ld) => `<script type="application/ld+json">${escapeJsonForScript(JSON.stringify(ld))}</script>`)
    .join("\n    ");

  // For artwork heroes (#564 variants), preload via imagesrcset so the browser
  // preload-scans the same WebP variant the <picture> element will render.
  // Without this, the preload fetches the original full-resolution JPEG while
  // the picture renders a smaller WebP — wasted bytes and Load Delay regressed.
  let lcpPreload = "";
  if (meta.lcpImagePreload) {
    const sources = getResponsivePictureSources(meta.lcpImagePreload);
    lcpPreload = sources
      ? `<link rel="preload" as="image" imagesrcset="${escapeHtml(sources.webpSrcSet)}" imagesizes="${escapeHtml(ARTWORK_SIZES.hero)}" fetchpriority="high">`
      : `<link rel="preload" as="image" href="${escapeHtml(meta.lcpImagePreload)}" fetchpriority="high">`;
  }

  return html
    .replace(/__META_TITLE__/g, escapeHtml(meta.title))
    .replace(/__META_DESCRIPTION__/g, escapeHtml(meta.description))
    .replace(/__META_CANONICAL__/g, escapeHtml(meta.ogUrl))
    .replace(/__META_OG_TITLE__/g, escapeHtml(meta.ogTitle))
    .replace(/__META_OG_DESCRIPTION__/g, escapeHtml(meta.ogDescription))
    .replace(/__META_OG_TYPE__/g, escapeHtml(meta.ogType))
    .replace(/__META_OG_URL__/g, escapeHtml(meta.ogUrl))
    .replace(/__META_OG_IMAGE__/g, escapeHtml(meta.ogImage))
    .replace(/__META_ROBOTS__/g, isProduction ? "" : '<meta name="robots" content="noindex, nofollow" />')
    .replace(/__JSON_LD__/g, jsonLdScripts)
    .replace(/__LCP_IMAGE_PRELOAD__/g, lcpPreload);
}

function toAbsoluteUrl(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

// Turn an artist's socialLinks JSONB into a schema.org sameAs array.
// Only absolute http(s) URLs are kept — empty strings and relative paths are
// dropped so we never emit a broken cross-link into structured data.
function extractSameAs(socialLinks: unknown): string[] {
  if (!socialLinks || typeof socialLinks !== "object") return [];
  const out: string[] = [];
  for (const value of Object.values(socialLinks as Record<string, unknown>)) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) out.push(trimmed);
  }
  return out;
}

// JSON.stringify does not escape `<`, `>` or `&`, so a JSON-LD payload built
// from attacker-controllable DB fields (artist bio, artwork title, ...) can
// break out of the surrounding <script type="application/ld+json"> tag —
// e.g. a bio of `</script><script>...` executes for every visitor of that
// page. Unicode-escaping the three characters that can form a tag delimiter
// (plus the two line separators that are valid JSON but invalid raw
// JS/HTML-script-context text) keeps the JSON semantically identical while
// making it inert as markup. (#683)
function escapeJsonForScript(json: string): string {
  return json
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/[\u2028]/g, "\\u2028")
    .replace(/[\u2029]/g, "\\u2029");
}

function escapeHtml(str: string): string {
  // Collapse whitespace before HTML-escaping. Source values like an artist's
  // bio can contain literal newlines/tabs; left as-is they break HTML
  // attribute parsing in stricter consumers (Facebook's OG scraper bails on
  // a meta tag whose `content="..."` value spans multiple physical lines).
  return str
    .replace(/\s+/g, " ")
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export { resolveMetaTags };