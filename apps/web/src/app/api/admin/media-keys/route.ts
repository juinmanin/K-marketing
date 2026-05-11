import { NextResponse } from "next/server";
import {
  applyWorkspaceCompanyCookie,
  getConfiguredMediaApiKey,
  getOrCreateWorkspaceCompany,
  maskApiKey,
  mediaApiKeyCookieName,
  mediaCookieOptions,
  sealApiKey,
  type MediaCredentialProvider,
} from "@/lib/server-ai-credentials";

export const runtime = "nodejs";

const PROVIDERS = ["gemini", "higgsfield", "elevenlabs"] as const;
const MEDIA_SERVER_ENV: Record<MediaCredentialProvider, string[]> = {
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  higgsfield: ["HIGGSFIELD_API_KEY"],
  elevenlabs: ["ELEVENLABS_API_KEY"],
};

function isMediaProvider(value: unknown): value is MediaCredentialProvider {
  return typeof value === "string" && PROVIDERS.includes(value as MediaCredentialProvider);
}

function providerStatus(provider: MediaCredentialProvider) {
  const configured = getConfiguredMediaApiKey(provider);
  return {
    provider,
    configured: Boolean(configured.apiKey),
    source: configured.source,
    maskedKey: configured.maskedKey,
    serverDefaultAvailable: configured.source === "server",
  };
}

function hasServerDefault(provider: MediaCredentialProvider) {
  return MEDIA_SERVER_ENV[provider].some((envName) => Boolean(process.env[envName]));
}

function withWorkspaceCookie(body: Record<string, unknown>, init?: ResponseInit) {
  const workspace = getOrCreateWorkspaceCompany();
  const response = NextResponse.json(body, init);
  return applyWorkspaceCompanyCookie(response, workspace);
}

export async function GET() {
  return withWorkspaceCookie({
    providers: Object.fromEntries(PROVIDERS.map((provider) => [provider, providerStatus(provider)])),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    provider?: unknown;
    apiKey?: unknown;
  } | null;

  if (!isMediaProvider(body?.provider)) {
    return withWorkspaceCookie({ message: "Unsupported media provider." }, { status: 400 });
  }

  const apiKey = typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
  if (apiKey.length < 8) {
    return withWorkspaceCookie({ message: "API key is too short." }, { status: 400 });
  }

  const response = withWorkspaceCookie({
    ...providerStatus(body.provider),
    configured: true,
    source: "admin",
    maskedKey: maskApiKey(apiKey),
    message: `${body.provider} API key was saved to this computer's encrypted HttpOnly browser cookie.`,
  });
  response.cookies.set(mediaApiKeyCookieName(body.provider), sealApiKey(apiKey), mediaCookieOptions());
  return response;
}

export async function DELETE(request: Request) {
  const body = (await request.json().catch(() => null)) as { provider?: unknown } | null;

  if (!isMediaProvider(body?.provider)) {
    return withWorkspaceCookie({ message: "Unsupported media provider." }, { status: 400 });
  }

  const response = withWorkspaceCookie({
    ...providerStatus(body.provider),
    configured: hasServerDefault(body.provider),
    source: hasServerDefault(body.provider) ? "server" : "none",
    maskedKey: "",
    message: `${body.provider} API key was removed from this computer.`,
  });
  response.cookies.set(mediaApiKeyCookieName(body.provider), "", {
    ...mediaCookieOptions(),
    maxAge: 0,
  });
  return response;
}
