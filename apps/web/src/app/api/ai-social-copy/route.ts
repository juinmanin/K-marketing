import { NextResponse } from "next/server";
import {
  applyWorkspaceCompanyCookie,
  getConfiguredOpenAiApiKey,
  getOrCreateWorkspaceCompany,
  logAiUsage,
} from "@/lib/server-ai-credentials";

const OPENAI_CHAT_API = "https://api.openai.com/v1/chat/completions";
const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini";

function coerceText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanDraft(value: Record<string, unknown>) {
  return {
    hook: coerceText(value.hook),
    caption: coerceText(value.caption),
    hashtags: coerceText(value.hashtags),
    visualPrompt: coerceText(value.visualPrompt),
    schedule: coerceText(value.schedule),
  };
}

export async function POST(request: Request) {
  const workspace = getOrCreateWorkspaceCompany();
  const { apiKey, source, companyId } = await getConfiguredOpenAiApiKey(workspace);
  const json = (body: Record<string, unknown>, init?: ResponseInit) =>
    applyWorkspaceCompanyCookie(NextResponse.json(body, init), workspace);

  if (!apiKey) {
    return json(
      { message: "OpenAI API key is not configured. Add a key in Settings > AI API." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const prompt = [
    "You are a senior social media copywriter for Korean export brands.",
    "Return JSON only with hook, caption, hashtags, visualPrompt, schedule.",
    "Write actual publish-ready social content, not instructions or explanations.",
    "Do not include Korean unless the target language is Korean.",
    "Respect local culture, platform style, prohibited claims, and ecommerce ad tone.",
    "Apply platformBestPractice strictly so Facebook, Instagram, LinkedIn, X, Threads, TikTok, and Shorts do not sound alike.",
    "Apply platformOutputContract as a hard output contract. If it conflicts with the fallback draft, rewrite the content to satisfy the platform contract.",
    "Facebook should be community/comment/inquiry led; Instagram should be visual, save/share, carousel friendly; LinkedIn should be buyer/proof led; TikTok/Shorts should be fast hook/storyboard led.",
    "TikTok and YouTube Shorts are both vertical, but TikTok must sound creator-native and trend-paced while YouTube Shorts must sound educational, sequential, and retention-led.",
    "Facebook and Instagram must not share the same hook or caption structure.",
    "If the Korean working draft contains strategy notes, convert them into natural public copy.",
    "The visualPrompt must be in the target language too and must describe a premium ad image ready for image generation.",
    "",
    JSON.stringify(
      {
        platform: body.platform,
        platformBestPractice: body.platformBestPractice,
        platformOutputContract: body.platformOutputContract,
        targetLanguage: body.targetLanguage,
        targetCountry: body.targetCountry,
        contentIntent: body.contentIntent,
        contentTone: body.contentTone,
        productName: body.productName,
        category: body.category,
        benefits: body.benefits,
        koreanWorkingDraft: body.koreanWorkingDraft,
        fallbackPublishDraft: body.fallbackPublishDraft,
      },
      null,
      2
    ),
  ].join("\n");

  try {
    const upstream = await fetch(OPENAI_CHAT_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: TEXT_MODEL,
        response_format: { type: "json_object" },
        temperature: 0.55,
        messages: [
          {
            role: "system",
            content:
              "You write localized, publish-ready social posts. Never return meta commentary.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message =
        payload?.error?.message || `OpenAI social copy request failed with status ${upstream.status}.`;
      await logAiUsage({
        companyId,
        operation: "social-copy",
        credentialSource: source,
        model: TEXT_MODEL,
        quality: "text",
        size: "text",
        promptChars: prompt.length,
        sourceImageBytes: 0,
        status: "error",
        errorMessage: message,
      });
      return json({ message }, { status: upstream.status });
    }

    const content = payload?.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    const draft = cleanDraft(parsed);

    await logAiUsage({
      companyId,
      operation: "social-copy",
      credentialSource: source,
      model: TEXT_MODEL,
      quality: "text",
      size: "text",
      promptChars: prompt.length,
      sourceImageBytes: 0,
      status: "success",
    });

    return json({ draft });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "AI social copy generation failed.";
    await logAiUsage({
      companyId,
      operation: "social-copy",
      credentialSource: source,
      model: TEXT_MODEL,
      quality: "text",
      size: "text",
      promptChars: prompt.length,
      sourceImageBytes: 0,
      status: "error",
      errorMessage: message,
    });
    return json({ message }, { status: 500 });
  }
}
