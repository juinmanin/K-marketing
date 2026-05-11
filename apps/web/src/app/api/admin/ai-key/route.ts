import { NextResponse } from "next/server";
import {
  OPENAI_API_KEY_COOKIE_NAME,
  applyWorkspaceCompanyCookie,
  getConfiguredOpenAiApiKey,
  getOrCreateWorkspaceCompany,
  isValidOpenAiApiKey,
  maskApiKey,
  openAiCookieOptions,
  sealApiKey,
} from "@/lib/server-ai-credentials";

export const runtime = "nodejs";

function withWorkspaceCookie(
  body: Record<string, unknown>,
  workspace: ReturnType<typeof getOrCreateWorkspaceCompany>,
  init?: ResponseInit
) {
  const response = NextResponse.json(body, init);
  return applyWorkspaceCompanyCookie(response, workspace);
}

async function testOpenAiApiKey(apiKey: string) {
  const response = await fetch("https://api.openai.com/v1/models", {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    return {
      ok: false,
      message:
        payload?.error?.message ||
        `OpenAI key check failed with status ${response.status}.`,
    };
  }

  return { ok: true, message: "OpenAI API key is valid." };
}

export async function GET() {
  const workspace = getOrCreateWorkspaceCompany();
  const configured = await getConfiguredOpenAiApiKey(workspace);

  return withWorkspaceCookie({
    configured: Boolean(configured.apiKey),
    source: configured.source,
    maskedKey: configured.maskedKey || "",
    companyId: workspace.companyId,
    serverDefaultAvailable: Boolean(process.env.OPENAI_API_KEY),
    storage:
      configured.source === "admin"
        ? "local-cookie"
        : configured.source === "server"
          ? "server-env"
          : "none",
    message:
      configured.source === "admin"
        ? "API key is active on this computer only."
        : configured.source === "server"
          ? "Using the server default API key."
          : "No API key is configured on this computer yet.",
  }, workspace);
}

export async function POST(request: Request) {
  const workspace = getOrCreateWorkspaceCompany();
  const body = (await request.json().catch(() => null)) as {
    apiKey?: string;
    companyName?: string;
    test?: boolean;
  } | null;
  const apiKey = body?.apiKey?.trim() || "";

  if (!isValidOpenAiApiKey(apiKey)) {
    return withWorkspaceCookie(
      { message: "OpenAI API key must start with sk- and look like a valid key." },
      workspace,
      { status: 400 }
    );
  }

  let testMessage = "";
  if (body?.test) {
    try {
      const check = await testOpenAiApiKey(apiKey);
      if (!check.ok) {
        return withWorkspaceCookie({ message: check.message }, workspace, { status: 400 });
      }
      testMessage = "API key was verified and saved.";
    } catch {
      testMessage =
        "API key was saved, but the live OpenAI connection check could not be completed.";
    }
  }

  const response = withWorkspaceCookie(
    {
      configured: true,
      source: "admin",
      maskedKey: maskApiKey(apiKey),
      companyId: workspace.companyId,
      storage: "local-cookie",
      message:
        testMessage ||
        "API key was saved to this computer's encrypted HttpOnly browser cookie.",
    },
    workspace
  );
  response.cookies.set(OPENAI_API_KEY_COOKIE_NAME, sealApiKey(apiKey), openAiCookieOptions());
  return response;
}

export async function DELETE() {
  const workspace = getOrCreateWorkspaceCompany();
  const response = withWorkspaceCookie(
    {
      configured: Boolean(process.env.OPENAI_API_KEY),
      source: process.env.OPENAI_API_KEY ? "server" : "none",
      maskedKey: process.env.OPENAI_API_KEY ? maskApiKey(process.env.OPENAI_API_KEY) : "",
      companyId: workspace.companyId,
      storage: process.env.OPENAI_API_KEY ? "server-env" : "none",
      message: process.env.OPENAI_API_KEY
        ? "Local API key was removed. Server default key is active."
        : "Local API key was removed from this computer.",
    },
    workspace
  );
  response.cookies.set(OPENAI_API_KEY_COOKIE_NAME, "", {
    ...openAiCookieOptions(),
    maxAge: 0,
  });
  return response;
}
