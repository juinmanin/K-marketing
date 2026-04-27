import { NextResponse } from "next/server";
import {
  OPENAI_API_KEY_COOKIE_NAME,
  applyWorkspaceCompanyCookie,
  deleteSupabaseOpenAiApiKey,
  getConfiguredOpenAiApiKey,
  getOrCreateWorkspaceCompany,
  isValidOpenAiApiKey,
  maskApiKey,
  openAiCookieOptions,
  saveSupabaseOpenAiApiKey,
  sealApiKey,
} from "@/lib/server-ai-credentials";
import { isSupabaseConfigured } from "@/lib/server-supabase";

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
  const supabaseConfigured = isSupabaseConfigured();

  return withWorkspaceCookie({
    configured: Boolean(configured.apiKey),
    source: configured.source,
    maskedKey: configured.maskedKey || "",
    companyId: workspace.companyId,
    supabaseConfigured,
    serverDefaultAvailable: Boolean(process.env.OPENAI_API_KEY),
    message:
      configured.source === "supabase"
        ? "Company API key is active in Supabase."
        : configured.source === "admin"
          ? "Local admin API key is active."
        : configured.source === "server"
          ? "Using the server default API key."
          : supabaseConfigured
            ? "Supabase is connected, but no company API key is saved yet."
            : "No API key is configured. Supabase env vars are not connected yet.",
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
  let verified = false;
  if (body?.test) {
    try {
      const check = await testOpenAiApiKey(apiKey);
      if (!check.ok) {
        return withWorkspaceCookie({ message: check.message }, workspace, { status: 400 });
      }
      verified = true;
      testMessage = "API key was verified and saved.";
    } catch {
      testMessage =
        "API key was saved, but the live OpenAI connection check could not be completed.";
    }
  }

  if (isSupabaseConfigured()) {
    try {
      await saveSupabaseOpenAiApiKey({
        companyId: workspace.companyId,
        companyName: body?.companyName,
        apiKey,
        verified,
      });

      const response = withWorkspaceCookie(
        {
          configured: true,
          source: "supabase",
          maskedKey: maskApiKey(apiKey),
          companyId: workspace.companyId,
          supabaseConfigured: true,
          message: testMessage || "Company API key was saved to Supabase.",
        },
        workspace
      );
      response.cookies.set(OPENAI_API_KEY_COOKIE_NAME, "", {
        ...openAiCookieOptions(),
        maxAge: 0,
      });
      return response;
    } catch (error) {
      return withWorkspaceCookie(
        {
          message:
            error instanceof Error
              ? error.message
              : "Supabase API key save failed.",
        },
        workspace,
        { status: 500 }
      );
    }
  }

  const response = withWorkspaceCookie(
    {
      configured: true,
      source: "admin",
      maskedKey: maskApiKey(apiKey),
      companyId: workspace.companyId,
      supabaseConfigured: false,
      message: testMessage || "API key was saved to the local encrypted cookie.",
    },
    workspace
  );
  response.cookies.set(OPENAI_API_KEY_COOKIE_NAME, sealApiKey(apiKey), openAiCookieOptions());
  return response;
}

export async function DELETE() {
  const workspace = getOrCreateWorkspaceCompany();
  if (isSupabaseConfigured()) {
    await deleteSupabaseOpenAiApiKey(workspace.companyId).catch(() => undefined);
  }

  const response = withWorkspaceCookie(
    {
      configured: Boolean(process.env.OPENAI_API_KEY),
      source: process.env.OPENAI_API_KEY ? "server" : "none",
      maskedKey: process.env.OPENAI_API_KEY ? maskApiKey(process.env.OPENAI_API_KEY) : "",
      companyId: workspace.companyId,
      supabaseConfigured: isSupabaseConfigured(),
      message: process.env.OPENAI_API_KEY
        ? "Company API key was removed. Server default key is active."
        : "Company API key was removed.",
    },
    workspace
  );
  response.cookies.set(OPENAI_API_KEY_COOKIE_NAME, "", {
    ...openAiCookieOptions(),
    maxAge: 0,
  });
  return response;
}
