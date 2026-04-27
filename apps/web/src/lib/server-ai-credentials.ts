import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "crypto";
import { isSupabaseConfigured, supabaseRest } from "@/lib/server-supabase";

const COOKIE_NAME = "kexport_openai_api_key_v1";
const COMPANY_COOKIE_NAME = "kexport_company_workspace_v1";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 90;
const COMPANY_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const volatileSecret = randomBytes(32).toString("hex");
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type AiCredentialSource = "supabase" | "admin" | "server" | "none";

export interface KexportWorkspaceCompany {
  companyId: string;
  isNew: boolean;
}

interface AiCredentialRow {
  key_ciphertext: string | null;
  key_mask: string | null;
  status: string | null;
}

function encryptionKey() {
  const secret =
    process.env.KEXPORT_CREDENTIAL_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.OPENAI_API_KEY ||
    volatileSecret;
  return createHash("sha256").update(secret).digest();
}

function encode(value: Buffer) {
  return value.toString("base64url");
}

function decode(value: string) {
  return Buffer.from(value, "base64url");
}

export function maskApiKey(apiKey: string) {
  if (!apiKey) return "";
  const trimmed = apiKey.trim();
  if (trimmed.length <= 12) return "sk-***";
  return `${trimmed.slice(0, 7)}...${trimmed.slice(-4)}`;
}

export function isValidOpenAiApiKey(value: string) {
  const apiKey = value.trim();
  return /^sk-[A-Za-z0-9_-]{20,}$/.test(apiKey);
}

export function sealApiKey(apiKey: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(apiKey.trim(), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${encode(iv)}.${encode(tag)}.${encode(encrypted)}`;
}

export function unsealApiKey(sealed: string | undefined) {
  if (!sealed) return "";

  try {
    const [version, iv, tag, encrypted] = sealed.split(".");
    if (version !== "v1" || !iv || !tag || !encrypted) return "";
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), decode(iv));
    decipher.setAuthTag(decode(tag));
    return Buffer.concat([
      decipher.update(decode(encrypted)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}

export function getStoredOpenAiApiKey() {
  return unsealApiKey(cookies().get(COOKIE_NAME)?.value);
}

export function getOrCreateWorkspaceCompany(): KexportWorkspaceCompany {
  const current = cookies().get(COMPANY_COOKIE_NAME)?.value || "";
  if (UUID_PATTERN.test(current)) {
    return { companyId: current, isNew: false };
  }

  return { companyId: randomUUID(), isNew: true };
}

export function applyWorkspaceCompanyCookie(
  response: NextResponse,
  workspace: KexportWorkspaceCompany
) {
  if (!workspace.isNew) return response;

  response.cookies.set(COMPANY_COOKIE_NAME, workspace.companyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COMPANY_COOKIE_MAX_AGE,
  });
  return response;
}

async function ensureSupabaseCompany(companyId: string, companyName?: string) {
  if (!isSupabaseConfigured()) return;

  await supabaseRest("companies?on_conflict=id", {
    method: "POST",
    body: JSON.stringify([
      {
        id: companyId,
        name: companyName?.trim() || "KExport Workspace",
        plan: "Free",
      },
    ]),
    prefer: "resolution=merge-duplicates,return=minimal",
  });
}

export async function getSupabaseOpenAiApiKey(companyId: string) {
  if (!isSupabaseConfigured()) return null;

  const rows = await supabaseRest<AiCredentialRow[]>(
    `ai_credentials?select=key_ciphertext,key_mask,status&company_id=eq.${companyId}&provider=eq.openai&limit=1`
  );
  const credential = rows?.[0];
  if (!credential || credential.status === "revoked") return null;

  const apiKey = unsealApiKey(credential.key_ciphertext || "");
  if (!apiKey) return null;

  return {
    apiKey,
    maskedKey: credential.key_mask || maskApiKey(apiKey),
  };
}

export async function saveSupabaseOpenAiApiKey({
  companyId,
  companyName,
  apiKey,
  verified,
}: {
  companyId: string;
  companyName?: string;
  apiKey: string;
  verified: boolean;
}) {
  await ensureSupabaseCompany(companyId, companyName);

  await supabaseRest("ai_credentials?on_conflict=company_id,provider", {
    method: "POST",
    body: JSON.stringify([
      {
        company_id: companyId,
        provider: "openai",
        key_ciphertext: sealApiKey(apiKey),
        key_mask: maskApiKey(apiKey),
        status: "active",
        last_verified_at: verified ? new Date().toISOString() : null,
      },
    ]),
    prefer: "resolution=merge-duplicates,return=minimal",
  });
}

export async function deleteSupabaseOpenAiApiKey(companyId: string) {
  if (!isSupabaseConfigured()) return;

  await supabaseRest(
    `ai_credentials?company_id=eq.${companyId}&provider=eq.openai`,
    {
      method: "DELETE",
      prefer: "return=minimal",
    }
  );
}

export async function logAiUsage({
  companyId,
  provider = "openai",
  operation,
  credentialSource,
  model,
  quality,
  size,
  promptChars,
  sourceImageBytes,
  status,
  errorMessage,
}: {
  companyId: string;
  provider?: string;
  operation: string;
  credentialSource: AiCredentialSource;
  model: string;
  quality: string;
  size: string;
  promptChars: number;
  sourceImageBytes: number;
  status: "success" | "error";
  errorMessage?: string;
}) {
  if (!isSupabaseConfigured()) return;

  try {
    await supabaseRest("ai_usage_logs", {
      method: "POST",
      body: JSON.stringify([
        {
          company_id: companyId,
          provider,
          operation,
          credential_source: credentialSource,
          model,
          quality,
          size,
          prompt_chars: promptChars,
          source_image_bytes: sourceImageBytes,
          status,
          error_message: errorMessage || null,
        },
      ]),
      prefer: "return=minimal",
    });
  } catch {
    // Usage logging must never block image generation.
  }
}

export async function getConfiguredOpenAiApiKey(
  workspace = getOrCreateWorkspaceCompany()
) {
  const supabaseKey = await getSupabaseOpenAiApiKey(workspace.companyId).catch(
    () => null
  );
  if (supabaseKey?.apiKey) {
    return {
      apiKey: supabaseKey.apiKey,
      source: "supabase" as const,
      maskedKey: supabaseKey.maskedKey,
      workspace,
      companyId: workspace.companyId,
    };
  }

  const storedKey = getStoredOpenAiApiKey();
  if (storedKey) {
    return {
      apiKey: storedKey,
      source: "admin" as const,
      maskedKey: maskApiKey(storedKey),
      workspace,
      companyId: workspace.companyId,
    };
  }

  const serverKey = process.env.OPENAI_API_KEY || "";
  if (serverKey) {
    return {
      apiKey: serverKey,
      source: "server" as const,
      maskedKey: maskApiKey(serverKey),
      workspace,
      companyId: workspace.companyId,
    };
  }

  return {
    apiKey: "",
    source: "none" as const,
    maskedKey: "",
    workspace,
    companyId: workspace.companyId,
  };
}

export function openAiCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}

export { COOKIE_NAME as OPENAI_API_KEY_COOKIE_NAME };
export { COMPANY_COOKIE_NAME as KEXPORT_COMPANY_COOKIE_NAME };
