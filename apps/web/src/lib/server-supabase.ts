type SupabaseRestOptions = RequestInit & {
  prefer?: string;
  allowMissing?: boolean;
};

export class SupabaseRestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "SupabaseRestError";
    this.status = status;
  }
}

function cleanUrl(value: string) {
  return value.replace(/\/+$/, "");
}

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!url || !serviceRoleKey) return null;

  return {
    url: cleanUrl(url),
    serviceRoleKey,
    schema: process.env.SUPABASE_DB_SCHEMA || "public",
  };
}

export function isSupabaseConfigured() {
  return Boolean(getSupabaseConfig());
}

export async function supabaseRest<T>(
  tableAndQuery: string,
  options: SupabaseRestOptions = {}
): Promise<T> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new SupabaseRestError(503, "Supabase is not configured.");
  }

  const headers = new Headers(options.headers);
  headers.set("apikey", config.serviceRoleKey);
  headers.set("Authorization", `Bearer ${config.serviceRoleKey}`);
  headers.set("Accept", "application/json");
  headers.set("Accept-Profile", config.schema);
  headers.set("Content-Profile", config.schema);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.prefer) {
    headers.set("Prefer", options.prefer);
  }

  const response = await fetch(`${config.url}/rest/v1/${tableAndQuery}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    if (options.allowMissing && response.status === 404) return payload as T;
    const message =
      payload?.message ||
      payload?.hint ||
      `Supabase request failed with status ${response.status}.`;
    throw new SupabaseRestError(response.status, message);
  }

  return payload as T;
}
