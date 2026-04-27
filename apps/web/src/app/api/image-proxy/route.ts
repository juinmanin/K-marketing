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
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (PRIVATE_HOSTS.some((prefix) => url.hostname.startsWith(prefix))) return null;
    return url;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("src") || "";
  const remoteUrl = safeUrl(source);

  if (!remoteUrl) {
    return NextResponse.json({ message: "Invalid image source." }, { status: 400 });
  }

  try {
    const upstream = await fetch(remoteUrl.href, {
      headers: {
        "user-agent": "KExport local prototype image proxy",
        accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      },
      redirect: "follow",
      cache: "force-cache",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { message: `Upstream image fetch failed: ${upstream.status}` },
        { status: 502 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ message: "Source is not an image." }, { status: 415 });
    }

    const data = await upstream.arrayBuffer();
    return new NextResponse(data, {
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch {
    return NextResponse.json({ message: "Image proxy fetch failed." }, { status: 502 });
  }
}
