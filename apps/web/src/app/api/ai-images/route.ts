import { NextResponse } from "next/server";
import {
  applyWorkspaceCompanyCookie,
  getConfiguredOpenAiApiKey,
  getOrCreateWorkspaceCompany,
  logAiUsage,
} from "@/lib/server-ai-credentials";

export const runtime = "nodejs";

const OPENAI_IMAGES_API = "https://api.openai.com/v1/images";
const SUPPORTED_MODELS = new Set(["gpt-image-2"]);
const SUPPORTED_QUALITIES = new Set(["low", "medium", "high"]);
const SUPPORTED_FORMATS = new Set(["png", "jpeg", "webp"]);
const SUPPORTED_BACKGROUNDS = new Set(["auto", "opaque"]);
const MAX_SOURCE_IMAGE_BYTES = 15 * 1024 * 1024;
const MIN_IMAGE_PIXELS = 655_360;
const MAX_IMAGE_PIXELS = 8_294_400;
const MAX_IMAGE_EDGE = 3839;

function parseText(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : fallback;
}

function parseImageFile(formData: FormData, key: string) {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : null;
}

function normalizeModel(value: string) {
  return SUPPORTED_MODELS.has(value) ? value : "gpt-image-2";
}

function normalizeSize(value: string) {
  const size = value || "1024x1536";
  if (size === "auto") return size;

  const match = size.match(/^(\d{3,4})x(\d{3,4})$/);
  if (!match) return "1024x1536";

  const width = Number(match[1]);
  const height = Number(match[2]);
  const pixels = width * height;
  const ratio = Math.max(width, height) / Math.min(width, height);

  if (
    width % 16 !== 0 ||
    height % 16 !== 0 ||
    width > MAX_IMAGE_EDGE ||
    height > MAX_IMAGE_EDGE ||
    ratio > 3 ||
    pixels < MIN_IMAGE_PIXELS ||
    pixels > MAX_IMAGE_PIXELS
  ) {
    return "1024x1536";
  }

  return size;
}

function normalizeQuality(value: string) {
  return SUPPORTED_QUALITIES.has(value) ? value : "medium";
}

function normalizeOutputFormat(value: string) {
  return SUPPORTED_FORMATS.has(value) ? value : "png";
}

function normalizeBackground(value: string) {
  return SUPPORTED_BACKGROUNDS.has(value) ? value : "opaque";
}

function normalizeCompression(value: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return undefined;
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

function imageExtension(contentType: string) {
  if (contentType.includes("jpeg")) return "jpg";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("gif")) return "gif";
  return "png";
}

async function fetchSourceImageUrl(sourceImageUrl: string) {
  const parsed = new URL(sourceImageUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https image URLs are supported.");
  }

  const response = await fetch(parsed.toString(), {
    headers: {
      "User-Agent": "KExport-App/1.0 image regeneration",
    },
  });

  if (!response.ok) {
    throw new Error("Source image URL could not be loaded.");
  }

  const contentType = response.headers.get("content-type") || "image/png";
  if (!contentType.toLowerCase().startsWith("image/")) {
    throw new Error("Source image URL did not return an image.");
  }

  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error("Source image is too large for AI regeneration.");
  }

  return new File([bytes], `reference.${imageExtension(contentType)}`, {
    type: contentType,
  });
}

export async function POST(request: Request) {
  const workspace = getOrCreateWorkspaceCompany();
  const { apiKey, source, companyId } = await getConfiguredOpenAiApiKey(workspace);
  const json = (body: Record<string, unknown>, init?: ResponseInit) =>
    applyWorkspaceCompanyCookie(NextResponse.json(body, init), workspace);

  if (!apiKey) {
    return json(
      { message: "OpenAI API key is not configured. Add a key in Admin Settings > AI API." },
      { status: 503 }
    );
  }

  const formData = await request.formData();
  const prompt = parseText(formData, "prompt");
  const model = normalizeModel(parseText(formData, "model", "gpt-image-2"));
  const size = normalizeSize(parseText(formData, "size"));
  const quality = normalizeQuality(parseText(formData, "quality"));
  const outputFormat = normalizeOutputFormat(parseText(formData, "outputFormat", "png"));
  const background = normalizeBackground(parseText(formData, "background", "opaque"));
  const outputCompression = normalizeCompression(parseText(formData, "outputCompression", ""));
  const sourceImageUrl = parseText(formData, "sourceImageUrl");
  let sourceImage = parseImageFile(formData, "sourceImage");

  if (!prompt) {
    return json(
      { message: "A prompt is required to generate an image." },
      { status: 400 }
    );
  }

  let sourceImageBytes = sourceImage?.size || 0;
  const operation = sourceImage || sourceImageUrl ? "image_edit" : "image_generation";

  try {
    if (!sourceImage && sourceImageUrl) {
      sourceImage = await fetchSourceImageUrl(sourceImageUrl);
      sourceImageBytes = sourceImage.size;
    }

    let upstream: Response;

    if (sourceImage) {
      const editForm = new FormData();
      editForm.append("model", model);
      editForm.append("prompt", prompt);
      editForm.append("size", size);
      editForm.append("quality", quality);
      editForm.append("background", background);
      editForm.append("output_format", outputFormat);
      if (outputCompression !== undefined && outputFormat !== "png") {
        editForm.append("output_compression", String(outputCompression));
      }
      editForm.append("image", sourceImage, sourceImage.name || "reference.png");

      upstream = await fetch(`${OPENAI_IMAGES_API}/edits`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: editForm,
      });
    } else {
      upstream = await fetch(`${OPENAI_IMAGES_API}/generations`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          prompt,
          size,
          quality,
          background,
          output_format: outputFormat,
          ...(outputCompression !== undefined && outputFormat !== "png"
            ? { output_compression: outputCompression }
            : {}),
        }),
      });
    }

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const message =
        payload?.error?.message ||
        "OpenAI image generation request failed.";
      await logAiUsage({
        companyId,
        operation,
        credentialSource: source,
        model,
        quality,
        size,
        promptChars: prompt.length,
        sourceImageBytes,
        status: "error",
        errorMessage: message,
      });
      return json({ message }, { status: upstream.status });
    }

    const image = payload?.data?.[0];
    if (!image?.b64_json) {
      const message = "OpenAI did not return an image payload.";
      await logAiUsage({
        companyId,
        operation,
        credentialSource: source,
        model,
        quality,
        size,
        promptChars: prompt.length,
        sourceImageBytes,
        status: "error",
        errorMessage: message,
      });
      return json({ message }, { status: 502 });
    }

    await logAiUsage({
        companyId,
        operation,
        credentialSource: source,
        model,
      quality,
      size,
      promptChars: prompt.length,
      sourceImageBytes,
      status: "success",
    });

    return json({
      imageBase64: image.b64_json,
      mimeType: `image/${outputFormat === "jpg" ? "jpeg" : outputFormat}`,
      credentialSource: source,
      companyId,
      model,
      size,
      quality,
      outputFormat,
      revisedPrompt:
        typeof image.revised_prompt === "string" ? image.revised_prompt : prompt,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Image generation failed unexpectedly.";
    await logAiUsage({
      companyId,
      operation,
      credentialSource: source,
      model,
      quality,
      size,
      promptChars: prompt.length,
      sourceImageBytes,
      status: "error",
      errorMessage: message,
    });
    return json({ message }, { status: 500 });
  }
}
