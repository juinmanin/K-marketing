import { NextResponse } from "next/server";
import {
  applyWorkspaceCompanyCookie,
  getConfiguredMediaApiKey,
  getOrCreateWorkspaceCompany,
} from "@/lib/server-ai-credentials";

export const runtime = "nodejs";

type AssetAction = "image" | "video" | "video-status" | "voice";

type ShortformAssetRequest = {
  action?: AssetAction;
  prompt?: string;
  narration?: string;
  languageCode?: string;
  imageUrl?: string;
  generationId?: string;
  statusUrl?: string;
  geminiModel?: string;
  higgsfieldBaseUrl?: string;
  higgsfieldDuration?: number;
  higgsfieldResolution?: string;
  elevenLabsVoiceId?: string;
  elevenLabsModel?: string;
};

const DEFAULT_GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";
const DEFAULT_HIGGSFIELD_BASE_URL = "https://higgsfieldapi.com/api/v1";
const DEFAULT_ELEVENLABS_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const DEFAULT_ELEVENLABS_MODEL = "eleven_multilingual_v2";

function json(body: Record<string, unknown>, init?: ResponseInit) {
  const workspace = getOrCreateWorkspaceCompany();
  return applyWorkspaceCompanyCookie(NextResponse.json(body, init), workspace);
}

function cleanText(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function clampDuration(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 5;
  return parsed >= 10 ? 10 : 5;
}

function normalizeResolution(value: unknown) {
  const text = cleanText(value, "720p");
  return ["480p", "720p", "1080p"].includes(text) ? text : "720p";
}

function normalizeBaseUrl(value: unknown) {
  const text = cleanText(value, DEFAULT_HIGGSFIELD_BASE_URL).replace(/\/+$/, "");
  return text || DEFAULT_HIGGSFIELD_BASE_URL;
}

function toBase64(buffer: ArrayBuffer) {
  return Buffer.from(buffer).toString("base64");
}

function firstInlineImage(payload: any) {
  const parts = payload?.candidates?.[0]?.content?.parts || payload?.parts || [];
  for (const part of parts) {
    const inlineData = part.inlineData || part.inline_data;
    const data = inlineData?.data;
    if (typeof data === "string" && data) {
      return {
        data,
        mimeType: inlineData.mimeType || inlineData.mime_type || "image/png",
      };
    }
  }
  return null;
}

async function generateGeminiImage(body: ShortformAssetRequest) {
  const prompt = cleanText(body.prompt);
  if (!prompt) return json({ message: "Image prompt is required." }, { status: 400 });

  const { apiKey, source } = getConfiguredMediaApiKey("gemini");
  if (!apiKey) {
    return json({ message: "Gemini API key is not configured in Settings." }, { status: 503 });
  }

  const model = cleanText(body.geminiModel, DEFAULT_GEMINI_IMAGE_MODEL);
  const requestBody: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };
  if (model.includes("preview-image-generation")) {
    requestBody.generationConfig = { responseModalities: ["IMAGE", "TEXT"] };
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(120000),
    }
  );
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    return json(
      { message: payload?.error?.message || `Gemini image request failed with status ${response.status}.` },
      { status: response.status }
    );
  }

  const image = firstInlineImage(payload);
  if (!image) {
    return json({ message: "Gemini did not return an image payload." }, { status: 502 });
  }

  return json({
    provider: "gemini",
    credentialSource: source,
    imageBase64: image.data,
    mimeType: image.mimeType,
    model,
  });
}

async function createHiggsfieldVideo(body: ShortformAssetRequest) {
  const prompt = cleanText(body.prompt);
  if (!prompt) return json({ message: "Video prompt is required." }, { status: 400 });

  const { apiKey, source } = getConfiguredMediaApiKey("higgsfield");
  if (!apiKey) {
    return json({ message: "Higgsfield API key is not configured in Settings." }, { status: 503 });
  }

  const baseUrl = normalizeBaseUrl(body.higgsfieldBaseUrl || process.env.HIGGSFIELD_API_BASE_URL);
  const payload = {
    prompt: prompt.slice(0, 1000),
    duration: clampDuration(body.higgsfieldDuration),
    resolution: normalizeResolution(body.higgsfieldResolution),
    aspect_ratio: "9:21",
    camera_fixed: true,
    ...(cleanText(body.imageUrl) ? { image_url: cleanText(body.imageUrl) } : {}),
  };
  const response = await fetch(`${baseUrl}/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(120000),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    return json(
      { message: result?.message || result?.error || `Higgsfield video request failed with status ${response.status}.` },
      { status: response.status }
    );
  }

  return json({
    provider: "higgsfield",
    credentialSource: source,
    baseUrl,
    generationId: result?.generation_id || result?.id || "",
    requestId: result?.request_id || "",
    status: result?.status || "pending",
    statusUrl: result?.status_url || "",
    videoUrl: result?.video_url || result?.url || "",
    raw: result,
  });
}

async function getHiggsfieldStatus(body: ShortformAssetRequest) {
  const { apiKey } = getConfiguredMediaApiKey("higgsfield");
  if (!apiKey) {
    return json({ message: "Higgsfield API key is not configured in Settings." }, { status: 503 });
  }

  const baseUrl = normalizeBaseUrl(body.higgsfieldBaseUrl || process.env.HIGGSFIELD_API_BASE_URL);
  const generationId = cleanText(body.generationId);
  const statusUrl = cleanText(body.statusUrl);
  if (!generationId && !statusUrl) {
    return json({ message: "A Higgsfield generation id or status URL is required." }, { status: 400 });
  }

  const url = statusUrl.startsWith("http")
    ? statusUrl
    : `${baseUrl}${statusUrl || `/status/${encodeURIComponent(generationId)}`}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    return json(
      { message: result?.message || result?.error || `Higgsfield status request failed with status ${response.status}.` },
      { status: response.status }
    );
  }

  return json({
    provider: "higgsfield",
    status: result?.status || "",
    videoUrl: result?.video_url || result?.url || result?.output?.video_url || "",
    raw: result,
  });
}

async function generateElevenLabsVoice(body: ShortformAssetRequest) {
  const text = cleanText(body.narration || body.prompt);
  if (!text) return json({ message: "Narration text is required." }, { status: 400 });

  const { apiKey, source } = getConfiguredMediaApiKey("elevenlabs");
  if (!apiKey) {
    return json({ message: "ElevenLabs API key is not configured in Settings." }, { status: 503 });
  }

  const voiceId =
    cleanText(body.elevenLabsVoiceId) ||
    process.env.ELEVENLABS_VOICE_ID ||
    DEFAULT_ELEVENLABS_VOICE_ID;
  const modelId = cleanText(body.elevenLabsModel, DEFAULT_ELEVENLABS_MODEL);
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      ...(cleanText(body.languageCode) ? { language_code: cleanText(body.languageCode) } : {}),
      voice_settings: {
        stability: 0.48,
        similarity_boost: 0.72,
        style: 0.18,
        use_speaker_boost: true,
      },
    }),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    return json(
      { message: payload?.detail?.message || payload?.message || `ElevenLabs TTS request failed with status ${response.status}.` },
      { status: response.status }
    );
  }

  const audio = await response.arrayBuffer();
  return json({
    provider: "elevenlabs",
    credentialSource: source,
    audioBase64: toBase64(audio),
    mimeType: response.headers.get("content-type") || "audio/mpeg",
    voiceId,
    model: modelId,
  });
}

export async function POST(request: Request) {
  const body = ((await request.json().catch(() => null)) || {}) as ShortformAssetRequest;
  const action = body?.action;

  try {
    if (action === "image") return await generateGeminiImage(body);
    if (action === "video") return await createHiggsfieldVideo(body);
    if (action === "video-status") return await getHiggsfieldStatus(body);
    if (action === "voice") return await generateElevenLabsVoice(body);
    return json({ message: "Unsupported shortform asset action." }, { status: 400 });
  } catch (error) {
    return json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Shortform asset generation failed unexpectedly.",
      },
      { status: 500 }
    );
  }
}
