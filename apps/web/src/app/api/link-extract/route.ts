import { NextResponse } from "next/server";

const PRIVATE_HOSTS = [
  "localhost",
  "127.",
  "10.",
  "192.168.",
  "172.16.",
  "172.17.",
  "172.18.",
  "172.19.",
  "172.20.",
  "172.21.",
  "172.22.",
  "172.23.",
  "172.24.",
  "172.25.",
  "172.26.",
  "172.27.",
  "172.28.",
  "172.29.",
  "172.30.",
  "172.31.",
];

function safeUrl(value: string) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) return null;
  if (PRIVATE_HOSTS.some((prefix) => url.hostname.startsWith(prefix))) return null;
  return url;
}

function pickMeta(html: string, names: string[]) {
  for (const name of names) {
    const propertyPattern = new RegExp(
      `<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i"
    );
    const contentFirstPattern = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["'][^>]*>`,
      "i"
    );
    const match = html.match(propertyPattern) || html.match(contentFirstPattern);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function pickTitle(html: string) {
  return (
    pickMeta(html, ["og:title", "twitter:title"]) ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ||
    "Untitled product page"
  );
}

function absolutize(value: string, base: URL) {
  try {
    return new URL(value, base).href;
  } catch {
    return "";
  }
}

function pickAttr(tag: string, name: string) {
  return (
    tag.match(new RegExp(`${name}=["']([^"']+)["']`, "i"))?.[1]?.trim() || ""
  );
}

function isMeaninglessImageCandidate(tag: string, src: string) {
  const lowerSrc = src.toLowerCase();
  const lowerTag = tag.toLowerCase();
  const width = Number(pickAttr(tag, "width") || "0");
  const height = Number(pickAttr(tag, "height") || "0");
  const marker = `${lowerSrc} ${lowerTag}`;

  return (
    !src ||
    /\.(svg|ico)(\?|#|$)/.test(lowerSrc) ||
    /favicon|logo|icon|sprite|placeholder|blank|loading|spinner|avatar|profile|user|author|account|member|emoji|smiley|pixel|1x1|noimage|default-image|dummy|badge/.test(
      marker
    ) ||
    (width > 0 && width <= 160 && height > 0 && height <= 160)
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { urls?: string[] };
  const urls = Array.isArray(body.urls) ? body.urls.slice(0, 5) : [];

  const results = await Promise.all(
    urls.map(async (rawUrl) => {
      try {
        const url = safeUrl(rawUrl);
        if (!url) throw new Error("Unsupported URL");

        const response = await fetch(url.href, {
          headers: {
            "user-agent": "KExport local prototype link extractor",
            accept: "text/html,application/xhtml+xml",
          },
          redirect: "follow",
        });
        const html = await response.text();
        const imgMatches = Array.from(
          html.matchAll(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi)
        );
        const imageCandidates = [
          pickMeta(html, ["og:image", "twitter:image"]),
          ...imgMatches
            .map((match) => {
              const rawTag = match[0];
              const rawSrc = match[1];
              const absoluteSrc = absolutize(rawSrc, url);
              if (isMeaninglessImageCandidate(rawTag, absoluteSrc)) return "";
              return absoluteSrc;
            })
            .filter(Boolean)
            .slice(0, 8),
        ]
          .map((src) => absolutize(src, url))
          .filter(Boolean);

        return {
          url: url.href,
          host: url.hostname.replace(/^www\./, ""),
          title: pickTitle(html),
          description:
            pickMeta(html, ["og:description", "twitter:description", "description"]) ||
            "No description was found. Review and rewrite this section in the editor.",
          images: Array.from(new Set(imageCandidates)).slice(0, 4),
          ok: true,
        };
      } catch {
        const fallbackUrl = (() => {
          try {
            return new URL(rawUrl);
          } catch {
            return new URL("https://invalid.local/product");
          }
        })();
        return {
          url: rawUrl,
          host: fallbackUrl.hostname.replace(/^www\./, ""),
          title: `${fallbackUrl.hostname.replace(/^www\./, "")} product page`,
          description:
            "The page could not be fetched directly, so a link-based draft was generated. Add or edit images in the editor.",
          images: [],
          ok: false,
        };
      }
    })
  );

  return NextResponse.json({ data: results });
}
