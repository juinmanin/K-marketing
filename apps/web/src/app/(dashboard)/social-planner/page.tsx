"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  ExternalLink,
  Film,
  Hash,
  Image as ImageIcon,
  Instagram,
  Layers3,
  Linkedin,
  MessageSquareText,
  Pencil,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Twitter,
  Volume2,
} from "lucide-react";
import { getEditorImageAssetObjectUrl, isEditorImageAssetRef } from "@/lib/editor-image-assets";
import {
  buildLayoutDocumentFromHtml,
  type LayoutDocument,
  type LayoutImageBlock,
  type LayoutTextBlock,
} from "@/lib/layout-document";
import {
  getGeneratedHtml,
  getGeneratedLayout,
  getProjectExtracts,
  getProjectInput,
  type ProjectInputState,
} from "@/lib/project-workspace";
import {
  DEFAULT_RESULT_PROJECT_ID,
  getActiveResultProjectId,
  getResultProjectOptions,
  readProjectSocialDrafts,
  saveProjectSocialDrafts,
  setActiveResultProjectId,
  type ResultProjectOption,
  type SocialDraft,
} from "@/lib/project-results";
import {
  DEFAULT_SETTINGS,
  SOCIAL_PLATFORMS,
  getKexportSettings,
  type KexportSettings,
} from "@/lib/settings";
import {
  PLATFORM_SIGNAL_PATTERNS,
  formatQualityGateIssues,
  hasBlockingQualityIssues,
  validateSocialQualityGate,
} from "@/lib/content-quality-gate";
import {
  assetPreviewUrl,
  dataUrlToBlob,
  listShortformAssets,
  saveShortformAsset,
  type ShortformAssetRecord,
} from "@/lib/shortform-asset-library";
import {
  buildShortformScenePackage,
  isShortformVideoPlatform,
  parseShortformScenePackage,
  type ParsedShortformScene,
  type ShortformLanguage,
} from "@/lib/shortform-scene-generator";

type ChannelConfig = {
  icon: React.ComponentType<{ className?: string }>;
  role: string;
  format: string;
  defaults: SocialDraft;
};

type DetailSourceImage = {
  id: string;
  src: string;
  previewSrc: string;
  alt: string;
  caption: string;
  overlayText: string;
  sectionLabel: string;
};

type DetailSource = {
  projectId: string;
  headline: string;
  lead: string;
  productName: string;
  market: string;
  category: string;
  benefits: string[];
  images: DetailSourceImage[];
};

type ChannelMode = "view" | "edit";
type ContentIntent = "comment" | "share" | "trend" | "empathy" | "boast" | "buyer";
type ContentTone = "emotional" | "empathy" | "proud" | "trend" | "professional";

type SocialRecipe = {
  intent: ContentIntent;
  tone: ContentTone;
};

type PlatformPlaybook = {
  positioning: string;
  hookRule: string;
  captionRule: string;
  visualRule: string;
  hashtagRule: string;
  requiredSignals: string[];
};

const PLATFORM_PLAYBOOKS: Record<string, PlatformPlaybook> = {
  Facebook: {
    positioning: "Community feed post that earns comments, questions, and Messenger inquiries.",
    hookRule: "Open with a friendly question or a relatable product choice.",
    captionRule: "Use 2-3 short paragraphs: context, value, then a direct comment or inquiry question.",
    visualRule: "Square or feed image, product plus lifestyle context, one question or inquiry CTA.",
    hashtagRule: "Use only a few broad hashtags; avoid looking like an Instagram tag block.",
    requiredSignals: ["question", "comment", "inquiry", "community"],
  },
  Instagram: {
    positioning: "Visual-first post or carousel that people save, share, and swipe.",
    hookRule: "Open with a short save-worthy beauty/product promise.",
    captionRule: "Use carousel rhythm: Slide 1 cover, Slide 2 detail, Slide 3 benefit, save/share CTA.",
    visualRule: "4:5 cover or carousel card, premium image, minimal overlay copy, strong first frame.",
    hashtagRule: "Use discovery hashtags and platform/category tags.",
    requiredSignals: ["save", "share", "carousel", "slide"],
  },
  Threads: {
    positioning: "Short conversational post that feels human and invites a reply.",
    hookRule: "Use one thought that sounds like a person noticing a product detail.",
    captionRule: "Keep it compact: observation, feeling, one reply question.",
    visualRule: "Minimal product card with whitespace and one conversational line.",
    hashtagRule: "Use very few hashtags or none beyond core discovery.",
    requiredSignals: ["reply", "conversation", "thought"],
  },
  X: {
    positioning: "Compact repost-friendly product note with one sharp point.",
    hookRule: "Lead with a concise product insight or timely market angle.",
    captionRule: "Stay under short-feed length; one point, one reason, one link-style CTA.",
    visualRule: "Compact card, bold keywords, no dense copy.",
    hashtagRule: "Use 1-3 hashtags maximum.",
    requiredSignals: ["repost", "compact", "brief"],
  },
  "YouTube Shorts": {
    positioning: "Educational vertical short that explains the product in a clear sequence.",
    hookRule: "First 3 seconds must promise a visible result, demo, or step-by-step reveal.",
    captionRule: "Write a storyboard with timed beats and retention-friendly captions.",
    visualRule: "9:16 vertical storyboard, step-by-step demo, clean captions, proof cue, CTA end card.",
    hashtagRule: "Use Shorts and category tags, not a long Instagram-style block.",
    requiredSignals: ["0-3s", "step", "shorts", "watch"],
  },
  LinkedIn: {
    positioning: "B2B buyer post for distributors, retailers, and trade partners.",
    hookRule: "Lead with market fit, retail readiness, or buyer value.",
    captionRule: "Separate consumer appeal from buyer proof: positioning, trust points, partnership CTA.",
    visualRule: "B2B brief card with product, proof points, certification/MOQ/lead-time space.",
    hashtagRule: "Use professional export and industry hashtags only.",
    requiredSignals: ["buyer", "distribution", "retail", "partnership"],
  },
  TikTok: {
    positioning: "Native short-form creator post with fast hook, motion, and comment energy.",
    hookRule: "Start with POV, routine surprise, or problem-solution in the first 3 seconds.",
    captionRule: "Use fast creator-style beats: hook, close-up, transformation/use moment, comment CTA.",
    visualRule: "9:16 mobile video, quick cuts, product-in-hand, text captions, trend pacing.",
    hashtagRule: "Use platform-native discovery and trend tags.",
    requiredSignals: ["0-3s", "POV", "creator", "trend"],
  },
};

const CONTENT_INTENTS: Array<{
  id: ContentIntent;
  label: string;
  cue: string;
  visualCue: string;
}> = [
  {
    id: "comment",
    label: "댓글유도글",
    cue: "질문형 마무리로 자연스럽게 댓글을 유도한다.",
    visualCue: "question sticker, comment bubble, one clear question overlay",
  },
  {
    id: "share",
    label: "공유유도글",
    cue: "친구나 동료에게 알려주고 싶은 실용적인 발견처럼 구성한다.",
    visualCue: "shareable tip card, clean before-and-after context, save/share CTA",
  },
  {
    id: "trend",
    label: "트렌드반영글",
    cue: "최근 루틴, 숏폼, 리뷰형 소비 흐름에 맞춰 빠르게 읽히는 문장으로 구성한다.",
    visualCue: "trend-inspired layout, short punchy overlay copy, mobile-first composition",
  },
  {
    id: "empathy",
    label: "공감글",
    cue: "고객이 겪는 작은 불편이나 바람을 먼저 짚고 제품을 자연스럽게 연결한다.",
    visualCue: "relatable daily scene, soft human context, problem-to-solution visual flow",
  },
  {
    id: "boast",
    label: "자랑글",
    cue: "브랜드와 제품의 강점을 자신 있게 보여주되 과장 표현은 피한다.",
    visualCue: "premium hero product shot, proof badges, confident headline composition",
  },
  {
    id: "buyer",
    label: "바이어제안글",
    cue: "소비자 매력과 공급 신뢰 정보를 함께 보여 바이어가 문의할 이유를 만든다.",
    visualCue: "B2B product brief card, trust points, export partnership CTA",
  },
];

const CONTENT_TONES: Array<{
  id: ContentTone;
  label: string;
  cue: string;
  visualCue: string;
}> = [
  {
    id: "emotional",
    label: "감성글",
    cue: "부드럽고 감각적인 표현을 쓰되 문장은 짧게 유지한다.",
    visualCue: "warm refined lighting, gentle negative space, elegant lifestyle mood",
  },
  {
    id: "empathy",
    label: "공감글",
    cue: "고객의 일상 언어와 고민을 먼저 반영한다.",
    visualCue: "relatable everyday setting, human-scale product use, approachable tone",
  },
  {
    id: "proud",
    label: "자랑글",
    cue: "한국 제품의 품질과 차별성을 선명하게 보여준다.",
    visualCue: "premium Korean export brand mood, confident product-first staging",
  },
  {
    id: "trend",
    label: "유행글",
    cue: "짧고 리듬감 있는 문장, 저장하고 싶은 카드형 흐름을 만든다.",
    visualCue: "social trend card, bold short copy, vertical-safe mobile composition",
  },
  {
    id: "professional",
    label: "전문글",
    cue: "신뢰 정보, 사용 맥락, 구매/문의 판단 근거를 차분하게 정리한다.",
    visualCue: "clean business-grade layout, proof-led design, restrained premium palette",
  },
];

const PLATFORM_DEFAULT_RECIPES: Record<string, SocialRecipe> = {
  Facebook: { intent: "comment", tone: "empathy" },
  Instagram: { intent: "share", tone: "emotional" },
  Threads: { intent: "comment", tone: "empathy" },
  X: { intent: "trend", tone: "trend" },
  "YouTube Shorts": { intent: "trend", tone: "trend" },
  LinkedIn: { intent: "buyer", tone: "professional" },
  TikTok: { intent: "trend", tone: "trend" },
};

function findIntent(intent: ContentIntent) {
  return CONTENT_INTENTS.find((item) => item.id === intent) || CONTENT_INTENTS[0];
}

function findTone(tone: ContentTone) {
  return CONTENT_TONES.find((item) => item.id === tone) || CONTENT_TONES[0];
}

function getRecipeForPlatform(platform: string, recipes: Record<string, SocialRecipe> = {}) {
  return recipes[platform] || PLATFORM_DEFAULT_RECIPES[platform] || {
    intent: "share",
    tone: "professional",
  };
}

function platformPracticeBrief(platform: string) {
  const playbook = PLATFORM_PLAYBOOKS[platform] || PLATFORM_PLAYBOOKS.Facebook;
  return [
    `Platform role: ${playbook.positioning}`,
    `Hook rule: ${playbook.hookRule}`,
    `Caption rule: ${playbook.captionRule}`,
    `Visual rule: ${playbook.visualRule}`,
    `Hashtag rule: ${playbook.hashtagRule}`,
    `Must feel different from other channels and include these platform signals where natural: ${playbook.requiredSignals.join(", ")}.`,
  ].join("\n");
}

function platformOutputContract(platform: string) {
  const contracts: Record<string, string> = {
    Facebook:
      "Return a Facebook post: hook must be a question; caption must include a community/inquiry cue and no carousel/storyboard wording.",
    Instagram:
      "Return an Instagram post: hook must be save/share oriented; caption must mention carousel or slide flow; visualPrompt must be 4:5 or carousel-first.",
    Threads:
      "Return a Threads post: hook and caption must feel conversational, short, and reply-driven; no long sales pitch.",
    X:
      "Return an X post: caption must be compact and repost-friendly; avoid paragraph-heavy copy and use 1-3 hashtags.",
    "YouTube Shorts":
      "Return a YouTube Shorts script: caption must use timed beats and step-by-step educational sequence; visualPrompt must be 9:16 storyboard.",
    LinkedIn:
      "Return a LinkedIn B2B post: caption must separate consumer value and buyer value; include distribution/retail/partnership or documentation cues.",
    TikTok:
      "Return a TikTok post: hook must feel like POV or fast creator content; caption must use 0-3s style beats and a comment CTA.",
  };
  return contracts[platform] || contracts.Facebook;
}

function platformHashtagLimit(platform: string, requestedCount: number) {
  const limits: Record<string, number> = {
    Facebook: 5,
    Instagram: 15,
    Threads: 4,
    X: 3,
    "YouTube Shorts": 8,
    LinkedIn: 5,
    TikTok: 10,
  };
  return Math.min(Math.max(3, requestedCount), limits[platform] || requestedCount);
}

const CHANNELS: Record<string, ChannelConfig> = {
  Facebook: {
    icon: MessageSquareText,
    role: "커뮤니티 반응과 구매 문의를 만드는 설명형 게시물",
    format: "Feed post + product image",
    defaults: {
      hook: "오늘 소개할 한국 수출 제품의 핵심 가치를 한눈에 확인해 보세요.",
      caption:
        "제품의 차별점, 사용 장면, 신뢰 정보를 함께 정리해 현지 소비자와 바이어가 바로 이해할 수 있는 게시물로 구성합니다.",
      hashtags: "#KProduct #ExportReady #KExport",
      visualPrompt: "제품 이미지 중심, 짧은 카피, 문의 CTA가 있는 정사각형 SNS 광고 이미지",
      schedule: "주 2회 / 현지 저녁 시간",
    },
  },
  Instagram: {
    icon: Instagram,
    role: "첫 화면에서 관심을 끄는 이미지 중심 소비자 게시물",
    format: "1:1 / 4:5 carousel",
    defaults: {
      hook: "첫 장에서 제품의 가장 강한 매력을 보여주세요.",
      caption:
        "짧은 문장, 감각적인 이미지, 핵심 포인트 3개로 저장하고 공유하기 쉬운 카드뉴스를 만듭니다.",
      hashtags: "#KBeauty #KLifestyle #DailyRoutine",
      visualPrompt: "프리미엄 제품컷, 여백 있는 배경, 짧은 현지어 오버레이, 4:5 캐러셀 첫 장",
      schedule: "주 3회 / 현지 점심 또는 저녁",
    },
  },
  Threads: {
    icon: MessageSquareText,
    role: "짧은 문장으로 제품 스토리와 고객 반응을 이어가는 대화형 포스트",
    format: "Short thread",
    defaults: {
      hook: "이 제품이 현지 고객에게 필요한 이유를 한 문장으로 시작하세요.",
      caption:
        "1문장 후킹, 3개의 짧은 설명, 마지막 질문형 CTA로 자연스럽게 댓글을 유도합니다.",
      hashtags: "#KBrand #ProductStory #Export",
      visualPrompt: "제품 이미지 1장과 짧은 질문형 카피가 들어간 미니 카드",
      schedule: "주 2회 / 반응 높은 시간대 테스트",
    },
  },
  X: {
    icon: Twitter,
    role: "빠르게 읽히는 소식형/런칭형 짧은 게시물",
    format: "Short post + image",
    defaults: {
      hook: "새로운 한국 제품을 찾는 바이어와 소비자에게 바로 전달할 한 줄.",
      caption:
        "핵심 기능, 차별점, 문의 CTA를 280자 안에 정리하고 이미지 한 장으로 보강합니다.",
      hashtags: "#KExport #KoreanProduct #GlobalTrade",
      visualPrompt: "제품 중심 와이드 이미지, 핵심 키워드 2개, 간결한 CTA",
      schedule: "주 2회 / 현지 업무시간",
    },
  },
  "YouTube Shorts": {
    icon: Film,
    role: "사용 방법과 변화 장면을 짧은 영상 스토리로 전달",
    format: "9:16 storyboard",
    defaults: {
      hook: "3초 안에 사용 장면과 결과 기대감을 보여주세요.",
      caption:
        "오프닝, 사용 장면, 핵심 포인트, CTA까지 5컷으로 나누어 쇼츠 대본을 만듭니다.",
      hashtags: "#Shorts #KProduct #HowToUse",
      visualPrompt: "9:16 세로 영상용 5컷 스토리보드, 제품 사용 장면, 현지어 자막 공간",
      schedule: "주 1회 / 주말 전 업로드",
    },
  },
  LinkedIn: {
    icon: Linkedin,
    role: "바이어와 유통 파트너를 설득하는 B2B 제안 게시물",
    format: "B2B post + one-page brief",
    defaults: {
      hook: "현지 유통 파트너에게 제안할 수 있는 한국 제품의 공급 가치를 정리합니다.",
      caption:
        "제품 경쟁력, 인증/신뢰 정보, MOQ/납기, 파트너십 CTA를 비즈니스 톤으로 구성합니다.",
      hashtags: "#B2B #Export #KoreanSupplier",
      visualPrompt: "바이어 제안용 깔끔한 제품 브리프 이미지, 신뢰 정보와 CTA 포함",
      schedule: "주 1회 / 현지 업무 시작 시간",
    },
  },
  TikTok: {
    icon: Film,
    role: "사용감과 전후 맥락을 빠르게 보여주는 숏폼 콘텐츠",
    format: "9:16 TikTok script",
    defaults: {
      hook: "첫 2초에 문제 상황을 보여주고 바로 제품 솔루션으로 전환하세요.",
      caption:
        "문제 공감, 제품 사용, 핵심 장점, 짧은 CTA 순서로 현지 소비자에게 맞는 숏폼 대본을 작성합니다.",
      hashtags: "#TikTokMadeMeTryIt #KProduct #DailyCare",
      visualPrompt: "세로형 광고 영상 콘티, 손 사용 장면, 제품 클로즈업, 현지어 자막 영역",
      schedule: "주 2회 / 저녁 피크 시간",
    },
  },
};

function defaultDrafts(platforms: string[]) {
  return Object.fromEntries(
    platforms.map((platform) => [
      platform,
      CHANNELS[platform]?.defaults || CHANNELS.Facebook.defaults,
    ])
  ) as Record<string, SocialDraft>;
}

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function meaningfulText(value: string) {
  const text = compactText(value);
  if (text.length < 2) return "";
  if (/Localized Market Strategy|Content language|Currency:|Category:/i.test(text)) {
    return "";
  }
  return text;
}

function getTextBlocks(layout: LayoutDocument) {
  return layout.sections.flatMap((section) =>
    section.blocks
      .filter((block): block is LayoutTextBlock => block.kind === "text")
      .map((block) => ({ ...block, sectionLabel: section.label }))
  );
}

function isUsableImage(src: string) {
  const lower = src.toLowerCase();
  return Boolean(
    src &&
      !/placeholder|blank|noimage|dummy|favicon|sprite|avatar|profile/.test(lower)
  );
}

function getImageBlocks(layout: LayoutDocument) {
  return layout.sections.flatMap((section) =>
    section.blocks
      .filter((block): block is LayoutImageBlock => block.kind === "image" && isUsableImage(block.src))
      .map((block) => ({ ...block, sectionLabel: section.label }))
  );
}

function findProjectIdWithDetailPage(preferredProjectId: string) {
  return preferredProjectId || DEFAULT_RESULT_PROJECT_ID;
}

function resolveLayout(projectId: string) {
  const layout = getGeneratedLayout(projectId);
  if (layout) return layout;

  const html = getGeneratedHtml(projectId);
  return html ? buildLayoutDocumentFromHtml(html) : null;
}

function pickHeadline(textBlocks: ReturnType<typeof getTextBlocks>, input: ProjectInputState) {
  return (
    textBlocks.find((block) => block.tag === "h1")?.text ||
    textBlocks.find((block) => block.tag === "h2")?.text ||
    input.brief.productName ||
    "제품 핵심 메시지"
  );
}

function pickLead(textBlocks: ReturnType<typeof getTextBlocks>, input: ProjectInputState) {
  const source =
    textBlocks.find((block) => block.tag === "p" && block.text.length > 12)?.text ||
    input.brief.usp ||
    input.brief.keySpecs ||
    "상세페이지의 핵심 장점을 SNS용 짧은 문장으로 재가공합니다.";
  return compactText(source);
}

function buildFallbackSource(settings: KexportSettings, projectId: string): DetailSource {
  const input = getProjectInput(projectId, settings);
  const productName = input.brief.productName || settings.brandGuide.brandName || "Korean export product";
  const market = input.brief.targetMarket || settings.projectDefaults.countryName;
  const category =
    input.brief.productCategory ||
    settings.projectDefaults.subcategories[0] ||
    settings.projectDefaults.categoryName;
  const benefits = [
    input.brief.usp,
    input.brief.keySpecs,
    input.brief.requiredTrustElements,
    input.brief.targetCustomer,
  ]
    .map((value) => compactText(value || ""))
    .filter(Boolean)
    .slice(0, 5);

  return {
    projectId,
    headline: input.brief.usp || `${productName} for ${market}`,
    lead:
      input.brief.keySpecs ||
      `${productName}의 핵심 장점을 ${market} 고객에게 맞는 SNS 콘텐츠로 재구성합니다.`,
    productName,
    market,
    category,
    benefits: benefits.length ? benefits : [`${category} 제품의 핵심 장점`, "사용 장면과 신뢰 정보를 함께 전달"],
    images: [],
  };
}

function buildHydrationSafeFallbackSource(settings: KexportSettings, projectId: string): DetailSource {
  const productName = settings.brandGuide.brandName || "Korean export product";
  const market = settings.projectDefaults.countryName;
  const category = settings.projectDefaults.subcategories[0] || settings.projectDefaults.categoryName;

  return {
    projectId,
    headline: `${productName} for ${market}`,
    lead: `${productName}의 핵심 장점을 ${market} 고객에게 맞는 SNS 콘텐츠로 재구성합니다.`,
    productName,
    market,
    category,
    benefits: [`${category} 제품의 핵심 장점`, "사용 장면과 신뢰 정보를 함께 전달"],
    images: [],
  };
}

async function buildDetailSource(
  settings: KexportSettings,
  selectedProjectId: string
): Promise<DetailSource | null> {
  const projectId = findProjectIdWithDetailPage(selectedProjectId);
  const layout = resolveLayout(projectId);
  if (!layout) return null;

  const input = getProjectInput(projectId, settings);
  const textBlocks = getTextBlocks(layout)
    .map((block) => ({ ...block, text: meaningfulText(block.text) }))
    .filter((block) => block.text);
  const imageBlocks = getImageBlocks(layout).slice(0, 8);

  const images = await Promise.all(
    imageBlocks.map(async (block, index) => {
      const overlayText = compactText((block.overlays || []).map((overlay) => overlay.text).join(" · "));
      const previewSrc =
        isEditorImageAssetRef(block.src)
          ? (await getEditorImageAssetObjectUrl(block.src).catch(() => null)) || ""
          : block.src;

      return {
        id: block.id || `image-${index + 1}`,
        src: block.src,
        previewSrc,
        alt: block.alt || `상세페이지 이미지 ${index + 1}`,
        caption: block.caption || "",
        overlayText,
        sectionLabel: block.sectionLabel || "상세페이지 이미지",
      };
    })
  );

  const benefits = textBlocks
    .filter((block) => block.tag === "li" || block.tag === "h3" || block.tag === "p")
    .map((block) => block.text)
    .filter(Boolean)
    .slice(0, 5);

  return {
    projectId,
    headline: pickHeadline(textBlocks, input),
    lead: pickLead(textBlocks, input),
    productName: input.brief.productName || pickHeadline(textBlocks, input),
    market: input.brief.targetMarket || settings.projectDefaults.countryName,
    category: input.brief.productCategory || settings.projectDefaults.subcategories[0] || settings.projectDefaults.categoryName,
    benefits,
    images: images.filter((image) => image.previewSrc || image.src),
  };
}

function hashtagBase(platform: string, source: DetailSource, count: number) {
  const words = [
    "KExport",
    "KoreanProduct",
    source.category.replace(/\s+/g, ""),
    source.market.replace(/\s+/g, ""),
    platform.replace(/\s+/g, ""),
    "ExportReady",
    "PremiumProduct",
    "GlobalMarket",
    "KBrand",
    "ProductStory",
    "BuyerReady",
    "DailyUse",
    "MadeInKorea",
    "BrandExport",
    "SocialCommerce",
  ]
    .map((word) => word.replace(/[^\p{L}\p{N}_-]/gu, ""))
    .filter(Boolean);

  return Array.from(new Set(words))
    .slice(0, Math.max(3, count))
    .map((word) => `#${word}`)
    .join(" ");
}

function imageDirection(platform: string, source: DetailSource, image: DetailSourceImage | undefined) {
  const playbook = PLATFORM_PLAYBOOKS[platform] || PLATFORM_PLAYBOOKS.Facebook;
  const ratio =
    platform === "TikTok" || platform === "YouTube Shorts"
      ? "9:16 vertical"
      : platform === "Instagram"
        ? "4:5 carousel cover"
        : "1:1 social card";
  const sourceText = image
    ? `Use detail page image "${image.alt}" from ${image.sectionLabel}. Existing overlay/caption: ${image.overlayText || image.caption || "none"}.`
    : "Use the main product visual from the detail page.";

  return `${sourceText} Recompose it as a premium ${ratio} advertisement for ${source.market}. ${playbook.visualRule} Keep the product first, use clean negative space, add short localized copy as editable overlay, avoid clutter, avoid Korean text unless Korean is the target language.`;
}

function buildShortScript(platform: string, source: DetailSource) {
  const benefit = source.benefits[0] || source.lead;
  return [
    `0-2초: ${source.headline}`,
    `3-6초: 제품 클로즈업과 사용 장면을 보여주며 "${benefit}" 메시지 전달`,
    `7-11초: 핵심 포인트 2가지를 화면 자막으로 분리`,
    `12-15초: ${source.market} 고객에게 맞는 짧은 CTA로 마무리`,
    platform === "YouTube Shorts"
      ? "설명란에는 제품 가치, 사용 상황, 문의 CTA를 3줄로 정리"
      : "댓글 유도 질문을 마지막 자막으로 추가",
  ].join("\n");
}

function buildSmartHook(platform: string, source: DetailSource, recipe: SocialRecipe) {
  const intent = findIntent(recipe.intent);
  const tone = findTone(recipe.tone);
  const product = source.productName || source.headline;
  const benefit = source.benefits[0] || source.lead;

  if (recipe.intent === "comment") {
    return `${source.market} 고객이라면, ${benefit} 중 어떤 점이 가장 먼저 와닿을까요?`;
  }
  if (recipe.intent === "share") {
    return `친구에게 알려주고 싶은 ${product}의 한 가지 이유`;
  }
  if (recipe.intent === "trend") {
    return `${source.market}에서 주목할 ${source.category} 루틴`;
  }
  if (recipe.intent === "empathy") {
    return `이런 순간에 ${product}가 더 자연스럽게 떠오릅니다`;
  }
  if (recipe.intent === "boast") {
    return `${source.market} 시장에 보여줄 한국 제품의 자신감`;
  }
  if (recipe.intent === "buyer" || platform === "LinkedIn") {
    return `${product} for ${source.market} buyers`;
  }

  return `${intent.label} · ${tone.label}: ${source.headline}`;
}

function buildSmartCaption(
  platform: string,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe
) {
  const working = buildKoreanWorkingDraft(platform, source, settings, recipe);
  return working.koreanCaption || "";
}

function buildSmartVisualPrompt(
  platform: string,
  source: DetailSource,
  image: DetailSourceImage | undefined,
  recipe: SocialRecipe,
  settings: KexportSettings
) {
  const intent = findIntent(recipe.intent);
  const tone = findTone(recipe.tone);
  const basePrompt = imageDirection(platform, source, image);
  const language = settings.projectDefaults.contentLanguage || "English";

  return [
    basePrompt,
    `${intent.visualCue}.`,
    `${tone.visualCue}.`,
    `Use final overlay copy in ${language}, keep it short and easy to edit.`,
    `Design should match ${platform} placement and include enough safe space for text.`,
    settings.ai.imagePromptGuide,
  ]
    .filter(Boolean)
    .join(" ");
}

type PublishLanguage = "ko" | "en" | "ja" | "ms" | "vi" | "id" | "zh" | "th" | "de" | "ar";

function hasHangul(value: string) {
  return /[가-힣]/.test(value);
}

function publishLanguage(settings: KexportSettings): PublishLanguage {
  const language = `${settings.projectDefaults.contentLanguage} ${settings.projectDefaults.countryCode}`.toLowerCase();
  if (/한국|korean|ko-?kr/.test(language)) return "ko";
  if (/日本|japanese|ja|jp/.test(language)) return "ja";
  if (/bahasa melayu|malay|my/.test(language)) return "ms";
  if (/tiếng việt|vietnam|vi|vn/.test(language)) return "vi";
  if (/bahasa indonesia|indonesia|id/.test(language)) return "id";
  if (/中文|chinese|zh|cn/.test(language)) return "zh";
  if (/thai|ไทย|th/.test(language)) return "th";
  if (/deutsch|german|de/.test(language)) return "de";
  if (/arabic|arab|ae/.test(language)) return "ar";
  return "en";
}

function publicMarket(settings: KexportSettings, language = publishLanguage(settings)) {
  const code = settings.projectDefaults.countryCode;
  const names: Record<string, Partial<Record<PublishLanguage, string>>> = {
    US: { en: "the United States", ja: "米国", ms: "Amerika Syarikat", vi: "Hoa Kỳ", id: "Amerika Serikat", zh: "美国", th: "สหรัฐอเมริกา", de: "die USA", ar: "الولايات المتحدة" },
    JP: { en: "Japan", ja: "日本", ms: "Jepun", vi: "Nhật Bản", id: "Jepang", zh: "日本", th: "ญี่ปุ่น", de: "Japan", ar: "اليابان" },
    MY: { en: "Malaysia", ja: "マレーシア", ms: "Malaysia", vi: "Malaysia", id: "Malaysia", zh: "马来西亚", th: "มาเลเซีย", de: "Malaysia", ar: "ماليزيا" },
    VN: { en: "Vietnam", ja: "ベトナム", ms: "Vietnam", vi: "Việt Nam", id: "Vietnam", zh: "越南", th: "เวียดนาม", de: "Vietnam", ar: "فيتنام" },
    ID: { en: "Indonesia", ja: "インドネシア", ms: "Indonesia", vi: "Indonesia", id: "Indonesia", zh: "印度尼西亚", th: "อินโดนีเซีย", de: "Indonesien", ar: "إندونيسيا" },
    TH: { en: "Thailand", ja: "タイ", ms: "Thailand", vi: "Thái Lan", id: "Thailand", zh: "泰国", th: "ไทย", de: "Thailand", ar: "تايلاند" },
    SG: { en: "Singapore", ja: "シンガポール", ms: "Singapura", vi: "Singapore", id: "Singapura", zh: "新加坡", th: "สิงคโปร์", de: "Singapur", ar: "سنغافورة" },
    CN: { en: "China", ja: "中国", ms: "China", vi: "Trung Quốc", id: "Tiongkok", zh: "中国", th: "จีน", de: "China", ar: "الصين" },
    DE: { en: "Germany", ja: "ドイツ", ms: "Jerman", vi: "Đức", id: "Jerman", zh: "德国", th: "เยอรมนี", de: "Deutschland", ar: "ألمانيا" },
    AE: { en: "the UAE", ja: "UAE", ms: "UAE", vi: "UAE", id: "UEA", zh: "阿联酋", th: "สหรัฐอาหรับเอมิเรตส์", de: "die VAE", ar: "الإمارات" },
  };
  return names[code]?.[language] || names[code]?.en || "the target market";
}

function publicProduct(source: DetailSource, settings: KexportSettings, language = publishLanguage(settings)) {
  const raw = compactText(source.productName || settings.brandGuide.brandName || "");
  const looksLikeSentence =
    raw.length > 46 ||
    /\b(tailored|market|message|core value|consumer|buyer|export-ready|for a)\b/i.test(raw);
  if (raw && !hasHangul(raw) && (language === "en" || !looksLikeSentence)) return raw;
  if (language === "ja") return "韓国発の商品";
  if (language === "ms") return "produk Korea ini";
  if (language === "vi") return "sản phẩm Hàn Quốc này";
  if (language === "id") return "produk Korea ini";
  if (language === "zh") return "这款韩国商品";
  if (language === "th") return "ผลิตภัณฑ์เกาหลีนี้";
  if (language === "de") return "dieses koreanische Produkt";
  if (language === "ar") return "هذا المنتج الكوري";
  return "this Korean product";
}

function publicCategory(source: DetailSource, settings: KexportSettings, language = publishLanguage(settings)) {
  const raw = `${source.category} ${settings.projectDefaults.categoryName} ${settings.projectDefaults.subcategories.join(" ")}`.toLowerCase();
  const isCosmetic = /cosmetic|beauty|skin|cleans|화장|뷰티|클렌/.test(raw);
  const isFood = /food|kimchi|snack|식품|음식|김치/.test(raw);
  const isDaily = /daily|living|household|생활|세제|위생/.test(raw);
  const labels = {
    en: isCosmetic ? "beauty routine" : isFood ? "food experience" : isDaily ? "daily-use routine" : "product experience",
    ja: isCosmetic ? "ビューティールーティン" : isFood ? "食の体験" : isDaily ? "毎日の使いやすさ" : "商品体験",
    ms: isCosmetic ? "rutin kecantikan" : isFood ? "pengalaman makanan" : isDaily ? "rutin harian" : "pengalaman produk",
    vi: isCosmetic ? "chu trình làm đẹp" : isFood ? "trải nghiệm ẩm thực" : isDaily ? "thói quen hằng ngày" : "trải nghiệm sản phẩm",
    id: isCosmetic ? "rutinitas kecantikan" : isFood ? "pengalaman makanan" : isDaily ? "rutinitas harian" : "pengalaman produk",
    zh: isCosmetic ? "美妆护理体验" : isFood ? "食品体验" : isDaily ? "日常使用体验" : "产品体验",
    th: isCosmetic ? "รูทีนความงาม" : isFood ? "ประสบการณ์ด้านอาหาร" : isDaily ? "การใช้งานประจำวัน" : "ประสบการณ์สินค้า",
    de: isCosmetic ? "Beauty-Routine" : isFood ? "Genusserlebnis" : isDaily ? "Alltagsroutine" : "Produkterlebnis",
    ar: isCosmetic ? "روتين الجمال" : isFood ? "تجربة الطعام" : isDaily ? "الاستخدام اليومي" : "تجربة المنتج",
    ko: isCosmetic ? "뷰티 루틴" : isFood ? "식품 경험" : isDaily ? "생활 루틴" : "제품 경험",
  } satisfies Record<PublishLanguage, string>;
  return labels[language];
}

function publicBenefit(source: DetailSource, settings: KexportSettings, language = publishLanguage(settings)) {
  const candidate = compactText(source.benefits.find((item) => item && !hasHangul(item)) || "");
  if (language === "en" && candidate) return candidate;
  const category = publicCategory(source, settings, language);
  const benefit = {
    en: `a cleaner, more confident ${category}`,
    ja: `心地よく続けやすい${category}`,
    ms: `${category} yang lebih selesa dan meyakinkan`,
    vi: `${category} dễ cảm nhận và đáng tin cậy hơn`,
    id: `${category} yang terasa nyaman dan meyakinkan`,
    zh: `更舒适、更值得信赖的${category}`,
    th: `${category}ที่มั่นใจและใช้งานง่ายขึ้น`,
    de: `ein klareres, vertrauenswürdiges ${category}`,
    ar: `${category} أكثر وضوحا وثقة`,
    ko: source.benefits[0] || source.lead,
  } satisfies Record<PublishLanguage, string>;
  return benefit[language];
}

function localizedHashtags(platform: string, source: DetailSource, settings: KexportSettings) {
  const language = publishLanguage(settings);
  const market = publicMarket(settings, language).replace(/\s+/g, "");
  const category = publicCategory(source, settings, language).replace(/\s+/g, "");
  const base: Record<PublishLanguage, string[]> = {
    en: ["KoreanProduct", "ExportReady", "KBeauty", "DailyRoutine", "PremiumProduct"],
    ja: ["韓国商品", "韓国コスメ", "毎日ケア", "日本向け", "プレミアム"],
    ms: ["ProdukKorea", "RutinHarian", "KecantikanKorea", "Malaysia", "ProdukPremium"],
    vi: ["SanPhamHanQuoc", "RoutineHangNgay", "KBeauty", "Vietnam", "HangCaoCap"],
    id: ["ProdukKorea", "RutinitasHarian", "KBeauty", "Indonesia", "ProdukPremium"],
    zh: ["韩国商品", "日常护理", "KBeauty", "优质产品", "跨境精选"],
    th: ["สินค้าเกาหลี", "รูทีนประจำวัน", "KBeauty", "สินค้าพรีเมียม", "ตลาดไทย"],
    de: ["KoreanProduct", "PremiumProdukt", "Alltagsroutine", "ExportReady", "KBeauty"],
    ar: ["منتج_كوري", "روتين_يومي", "جمال_كوري", "منتج_مميز", "تصدير"],
    ko: ["KExport", "한국제품", "수출상품", "프리미엄", "데일리루틴"],
  };
  return Array.from(
    new Set([...base[language], market, category, platform.replace(/\s+/g, "")])
  )
    .slice(0, platformHashtagLimit(platform, settings.social.hashtagCount))
    .map((tag) => `#${tag.replace(/[^\p{L}\p{N}_-]/gu, "")}`)
    .join(" ");
}

function localizedSchedule(platform: string, settings: KexportSettings) {
  const language = publishLanguage(settings);
  const isShort = platform === "TikTok" || platform === "YouTube Shorts";
  if (language === "ja") return isShort ? "週2回 / 夜の視聴時間帯" : "週2〜3回 / 昼または夜";
  if (language === "ms") return isShort ? "2 kali seminggu / waktu malam" : "2-3 kali seminggu / tengah hari atau malam";
  if (language === "vi") return isShort ? "2 lần/tuần / buổi tối" : "2-3 lần/tuần / trưa hoặc tối";
  if (language === "id") return isShort ? "2 kali seminggu / malam hari" : "2-3 kali seminggu / siang atau malam";
  if (language === "zh") return isShort ? "每周2次 / 晚间时段" : "每周2-3次 / 午间或晚间";
  if (language === "th") return isShort ? "สัปดาห์ละ 2 ครั้ง / ช่วงเย็น" : "สัปดาห์ละ 2-3 ครั้ง / กลางวันหรือเย็น";
  if (language === "de") return isShort ? "2x pro Woche / abends" : "2-3x pro Woche / mittags oder abends";
  if (language === "ar") return isShort ? "مرتان أسبوعيا / وقت المساء" : "2-3 مرات أسبوعيا / الظهر أو المساء";
  if (language === "ko") return isShort ? "주 2회 / 저녁 피크 시간" : "주 2-3회 / 점심 또는 저녁";
  return isShort ? "2 times per week / evening peak time" : "2-3 times per week / lunch or evening";
}

function hasScenePackage(value: string | undefined) {
  return Boolean(value && /^Scene\s+1\s+\|/m.test(value));
}

function applyShortformVideoScenes(
  platform: string,
  draft: SocialDraft,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe,
  force = false
): SocialDraft {
  if (!isShortformVideoPlatform(platform)) return draft;

  const existingScenePackage = hasScenePackage(draft.visualPrompt)
    ? draft.visualPrompt
    : hasScenePackage(draft.koreanVisualPrompt)
      ? draft.koreanVisualPrompt
      : hasScenePackage(draft.shortformScenes)
        ? draft.shortformScenes
        : "";

  if (!force && existingScenePackage) {
    return {
      ...draft,
      visualPrompt: existingScenePackage,
      shortformScenes: existingScenePackage,
    };
  }

  const language = publishLanguage(settings) as ShortformLanguage;
  const scenePackage = buildShortformScenePackage({
    platform,
    countryCode: settings.projectDefaults.countryCode,
    targetCountry: publicMarket(settings, "en"),
    targetLanguage: settings.projectDefaults.contentLanguage,
    language,
    productName: publicProduct(source, settings, language),
    category: publicCategory(source, settings, language),
    benefit: publicBenefit(source, settings, language),
    supportPoints: source.benefits,
    cta:
      language === "en" &&
      settings.brandGuide.defaultCta &&
      !hasHangul(settings.brandGuide.defaultCta)
        ? settings.brandGuide.defaultCta
        : draft.hook || draft.koreanHook || "Learn more",
    recipeIntent: recipe.intent,
    recipeTone: recipe.tone,
    sourceImageHint:
      source.images[0]?.alt ||
      source.images[0]?.caption ||
      source.images[0]?.overlayText ||
      source.lead,
  });

  return {
    ...draft,
    visualPrompt: scenePackage.formatted,
    koreanVisualPrompt: scenePackage.formatted,
    shortformScenes: scenePackage.formatted,
    shortformStructure: `${scenePackage.structureId}. ${scenePackage.structureTitle}`,
    shortformSceneCount: scenePackage.sceneCount,
  };
}

function buildPlatformKoreanDraft({
  platform,
  product,
  benefit,
  cta,
  intentEnding,
  toneLead,
  recipe,
}: {
  platform: string;
  product: string;
  benefit: string;
  cta: string;
  intentEnding: string;
  toneLead: string;
  recipe: SocialRecipe;
}): Pick<SocialDraft, "koreanHook" | "koreanCaption" | "koreanVisualPrompt"> {
  const commentLine =
    recipe.intent === "comment"
      ? intentEnding
      : "궁금한 점이 있다면 댓글이나 메시지로 편하게 남겨주세요.";
  const shareLine =
    recipe.intent === "share"
      ? "나중에 다시 보고 싶다면 저장하고, 필요한 사람에게 공유해 주세요."
      : cta;

  if (platform === "Instagram") {
    return {
      koreanHook: `저장해두고 싶은 ${product}의 첫 장면`,
      koreanCaption: [
        toneLead,
        "",
        `사진 한 장에서 가장 먼저 보여줄 가치는 ${benefit}입니다.`,
        "캐러셀 첫 장은 제품이 먼저 보이게, 다음 장은 사용 장면과 짧은 포인트로 이어갑니다.",
        "",
        "1. 첫 장: 제품과 핵심 카피",
        "2. 두 번째 장: 사용감 또는 루틴 장면",
        "3. 마지막 장: 짧은 CTA",
        "",
        shareLine,
      ].join("\n"),
      koreanVisualPrompt:
        "Instagram 4:5 캐러셀 커버 광고 이미지. 제품을 크게 보여주고, 짧은 감성 카피를 여백 위에 배치한다. 저장하고 싶은 카드뉴스처럼 깨끗한 조명, 미니멀한 배경, 현지어 오버레이 공간을 확보한다.",
    };
  }

  if (platform === "Facebook") {
    return {
      koreanHook: `${product}, 가장 먼저 궁금한 점은 무엇인가요?`,
      koreanCaption: [
        toneLead,
        "",
        `${product}은 ${benefit}을 중심으로 첫 화면에서 바로 이해되는 제품 경험을 제안합니다.`,
        "사진 속 사용 장면과 제품 포인트를 함께 보면서 구매 전 확인하고 싶은 부분을 자연스럽게 살펴볼 수 있습니다.",
        "",
        commentLine,
      ].join("\n"),
      koreanVisualPrompt:
        "Facebook 피드용 정사각형 광고 이미지. 제품과 사용 장면을 함께 배치하고, 댓글을 부르는 짧은 질문형 카피와 문의 CTA를 넣는다. 너무 많은 텍스트를 피하고 신뢰감 있는 라이프스타일 톤으로 구성한다.",
    };
  }

  if (platform === "LinkedIn") {
    return {
      koreanHook: `${product}을 해외 바이어에게 제안할 이유`,
      koreanCaption: [
        `${product}은 ${benefit}을 중심으로 현지 유통 파트너가 검토하기 쉬운 제품 메시지를 제공합니다.`,
        "",
        "소비자에게는 명확한 사용 가치를, 바이어에게는 공급 신뢰와 시장 적용 가능성을 함께 보여주는 구성이 중요합니다.",
        "인증, 납기, MOQ, OEM/ODM 가능 여부가 있다면 게시물 본문과 이미지 카드에 함께 정리하면 문의 전환에 도움이 됩니다.",
        "",
        "파트너십 또는 유통 문의가 필요하다면 자료 요청을 남겨주세요.",
      ].join("\n"),
      koreanVisualPrompt:
        "LinkedIn B2B 피드용 제품 브리프 이미지. 제품 사진, 핵심 가치 3개, 신뢰 요소, 파트너십 CTA를 카드형으로 정리한다. 과한 감성보다 전문적이고 깨끗한 수출 제안서 톤을 사용한다.",
    };
  }

  if (platform === "TikTok" || platform === "YouTube Shorts") {
    return {
      koreanHook: `첫 3초에 보여줄 ${product} 사용 장면`,
      koreanCaption: [
        `0-3초: "${benefit}"을 한눈에 보여주는 사용 전 장면`,
        `3-7초: ${product} 클로즈업과 실제 사용 장면`,
        "7-12초: 핵심 포인트를 짧은 자막 2개로 분리",
        `12-15초: ${cta}`,
        "",
        commentLine,
      ].join("\n"),
      koreanVisualPrompt:
        "9:16 숏폼 광고 영상 콘티. 첫 3초에 제품 사용 장면과 결과 기대감을 보여주고, 손 사용 장면, 제품 클로즈업, 짧은 자막, 마지막 CTA 버튼을 빠르게 연결한다.",
    };
  }

  if (platform === "Threads") {
    return {
      koreanHook: `${product}, 이런 점 때문에 다시 보게 됩니다.`,
      koreanCaption: [
        `${benefit}.`,
        "처음 보는 사람도 바로 이해할 수 있게 한 문장으로 짧게 보여주는 게 좋습니다.",
        commentLine,
      ].join("\n\n"),
      koreanVisualPrompt:
        "Threads용 미니 카드 이미지. 제품 하나, 짧은 질문형 문장 하나, 댓글을 부르는 심플한 구성. 텍스트는 적고 대화가 이어질 여백을 둔다.",
    };
  }

  if (platform === "X") {
    return {
      koreanHook: `${product}의 핵심 가치 한 줄`,
      koreanCaption: [
        `${product}: ${benefit}.`,
        shareLine,
      ].join("\n\n"),
      koreanVisualPrompt:
        "X 피드용 간결한 제품 카드. 제품 컷과 핵심 키워드 2개만 크게 배치하고, 리포스트하기 쉬운 짧은 문구를 사용한다.",
    };
  }

  return {
    koreanHook: `${product}의 매력을 한 장면으로 전합니다`,
    koreanCaption: [
      toneLead,
      "",
      `${product}은 ${benefit}을 중심으로 고객이 첫 화면에서 바로 이해할 수 있게 보여줍니다.`,
      "",
      intentEnding,
      "",
      cta,
    ].join("\n"),
    koreanVisualPrompt:
      "SNS 광고 이미지. 제품을 가장 먼저 보이게 배치하고, 짧은 현지어 카피가 들어갈 여백을 확보한다. 고급스럽고 상업적인 조명, 깨끗한 배경, 모바일에서 읽기 쉬운 구성.",
  };
}

function buildEnglishPlatformDraft({
  platform,
  product,
  market,
  category,
  benefit,
  cta,
  recipe,
}: {
  platform: string;
  product: string;
  market: string;
  category: string;
  benefit: string;
  cta: string;
  recipe: SocialRecipe;
}) {
  const playbook = PLATFORM_PLAYBOOKS[platform] || PLATFORM_PLAYBOOKS.Facebook;
  const commentCta =
    recipe.intent === "comment"
      ? "What would you check first before trying it? Tell us in the comments."
      : recipe.intent === "share"
        ? "Save this for your next product discovery moment, or share it with someone who would appreciate it."
        : recipe.intent === "buyer"
          ? "For retail, distribution, or partnership inquiries, contact us for details."
          : cta;

  if (platform === "Instagram") {
    return {
      hook: `Save this ${category} idea for your next shelf refresh.`,
      caption: [
        `A clean first impression can make a daily product feel easier to remember.`,
        "",
        `Slide 1: ${product} as the hero.`,
        `Slide 2: the texture, routine, or use moment.`,
        `Slide 3: ${benefit}.`,
        "",
        "Save this if your routine needs one clearer product cue.",
      ].join("\n"),
      prompt: `Create a premium Instagram 4:5 carousel cover for ${market}. Feature ${product} first, use clean negative space, soft commercial lighting, and a short save/share English overlay. Make it image-led, polished, and easy to crop for carousel cards. ${playbook.visualRule}`,
    };
  }

  if (platform === "Facebook") {
    return {
      hook: `What would you want to know first about ${product}?`,
      caption: [
        `When people discover a new product, the first question is simple: does it fit my daily life?`,
        "",
        `${product} brings ${benefit} to customers in ${market}, with a clear product image and an easy reason to ask for more information.`,
        "",
        "Which detail matters most to you: routine fit, texture, origin, or price?",
      ].join("\n"),
      prompt: `Create a premium Facebook feed product image for ${market}. Combine product and lifestyle context, keep the copy conversational, include one clear question or Messenger inquiry CTA, and avoid clutter. Use only a few visual proof points. ${playbook.visualRule}`,
    };
  }

  if (platform === "LinkedIn") {
    return {
      hook: `${product} for ${market} buyers and retail partners.`,
      caption: [
        `${product} is prepared for ${market} buyers who need both consumer appeal and clear review points.`,
        "",
        `Consumer value: ${benefit}.`,
        "Buyer value: export-ready positioning, practical product communication, and a concise partnership path.",
        "Review focus: distribution fit, packaging discussion, documentation, MOQ, and lead-time confirmation.",
        "",
        "For distribution, retail, or partnership inquiries, contact us for product details.",
      ].join("\n"),
      prompt: `Create a clean LinkedIn B2B product brief image for ${market}. Show ${product}, three buyer proof points, a premium restrained layout, and a partnership CTA. Avoid casual creator styling. ${playbook.visualRule}`,
    };
  }

  if (platform === "TikTok") {
    return {
      hook: `POV: your routine gets one cleaner product moment.`,
      caption: [
        `0-3s: open with a routine problem people recognize fast.`,
        `3-7s: quick close-up of ${product} in hand or on the counter.`,
        `7-12s: show the use moment with one bold caption: ${benefit}.`,
        `12-15s: ask viewers what they would try first.`,
        "",
        "Drop your routine question in the comments.",
      ].join("\n"),
      prompt: `Create a vertical 9:16 TikTok ad for ${market}. Use a creator-style POV, fast cuts, product-in-hand close-ups, trend-paced captions, and a comment CTA. ${playbook.visualRule}`,
    };
  }

  if (platform === "YouTube Shorts") {
    return {
      hook: `Watch this ${category} routine in three simple steps.`,
      caption: [
        `0-3s: show the finished clean product moment first.`,
        `3-8s: explain step 1 with ${product} on screen.`,
        `8-13s: show a close-up proof cue linked to ${benefit}.`,
        `13-18s: end with a clear ${cta} end card.`,
        "",
        "Watch the full detail before choosing your next routine product.",
      ].join("\n"),
      prompt: `Create a vertical 9:16 YouTube Shorts storyboard for ${market}. Use educational pacing, step-by-step captions, product close-ups, retention-friendly framing, and a clear CTA end card. ${playbook.visualRule}`,
    };
  }

  if (platform === "Threads") {
    return {
      hook: `${product} feels like one of those product details people notice twice.`,
      caption: [
        `${benefit}.`,
        "Simple enough to understand at a glance.",
        "Interesting enough to ask about.",
        "What would you want to know first?",
      ].join("\n\n"),
      prompt: `Create a simple Threads-friendly product card for ${market}. One product image, one conversational question, minimal copy, and enough space for replies-focused posting. ${playbook.visualRule}`,
    };
  }

  if (platform === "X") {
    return {
      hook: `${product}: ${benefit}.`,
      caption: [`One Korean product, one clear reason to look closer.`, `${cta}`].join("\n"),
      prompt: `Create a compact X feed product card for ${market}. Product first, two bold keywords, minimal text, and a repost-friendly visual structure. ${playbook.visualRule}`,
    };
  }

  return {
    hook:
      recipe.intent === "comment"
        ? `What would you notice first about ${product}?`
        : `${product} made for a more confident ${category}`,
    caption: [
      `A small daily choice can change how a product feels in your routine.`,
      `${product} brings ${benefit} to customers in ${market}, with a clean first impression and an easy reason to take a closer look.`,
      commentCta,
    ].join("\n\n"),
    prompt: `Create a premium ${platform} advertisement for ${market}. Feature ${product} first, express ${benefit}, use refined lighting, clean negative space, and short English overlay copy. Remove Korean text and keep the layout ready for posting.`,
  };
}

type LocalizedPlatformCopy = { hook: string; caption: string; prompt: string };

function buildLocalizedPlatformDraft({
  language,
  platform,
  product,
  market,
  category,
  benefit,
  cta,
}: {
  language: PublishLanguage;
  platform: string;
  product: string;
  market: string;
  category: string;
  benefit: string;
  cta: string;
}): LocalizedPlatformCopy | null {
  if (language === "ja") {
    if (platform === "Facebook") {
      return {
        hook: `${product}を選ぶ前に、一番気になるポイントは何ですか？`,
        caption: [
          `毎日の${category}は、見た目の印象だけでなく、続けやすさも大切です。`,
          `${product}は、${market}のお客様に${benefit}を届けるために、分かりやすい商品メッセージで紹介します。`,
          "使い心地、価格、原産国、パッケージ。あなたなら最初にどこを確認しますか？コメントで教えてください。",
        ].join("\n\n"),
        prompt: `${market}向けFacebookフィード広告。${product}を主役に、生活感のある背景と質問型コピーを配置。コメントや問い合わせにつながる親しみやすい構成。韓国語テキストは削除する。`,
      };
    }
    if (platform === "Instagram") {
      return {
        hook: `保存しておきたい、${category}の新しい選択。`,
        caption: [
          `1枚目：${product}を大きく見せるメインビジュアル。`,
          `2枚目：毎日の使いやすさが伝わるシーン。`,
          `3枚目：${benefit}を短く分かりやすく。`,
          "気になる方は保存して、次の商品選びの参考にしてください。",
        ].join("\n"),
        prompt: `${market}向けInstagram 4:5カルーセル表紙。${product}を大きく配置し、余白と上質な光で保存したくなる雰囲気にする。短い日本語コピーのみ使用し、韓国語は削除する。`,
      };
    }
    if (platform === "LinkedIn") {
      return {
        hook: `${market}のバイヤーに向けた、韓国発${category}提案。`,
        caption: [
          `${product}は、消費者に伝わる魅力と、バイヤーが確認しやすい情報を分けて提案できます。`,
          `消費者価値：${benefit}。`,
          "商談価値：流通、パッケージ、書類、MOQ、納期確認まで整理しやすい商品ストーリー。",
          "小売、流通、パートナーシップのご相談をお待ちしています。",
        ].join("\n\n"),
        prompt: `${market}向けLinkedIn用B2B商品カード。${product}、バイヤー向け証明ポイント、流通・小売・パートナーシップCTAを整理した落ち着いたデザイン。`,
      };
    }
    if (platform === "TikTok") {
      return {
        hook: `POV：毎日の${category}が少し気持ちよく変わる瞬間。`,
        caption: [
          `0〜3秒：${category}の小さな悩みを見せる。`,
          `3〜7秒：${product}を手元で見せる。`,
          `7〜12秒：${benefit}を短い字幕で伝える。`,
          "最後：あなたならどのシーンで使いたい？コメントで教えてください。",
        ].join("\n"),
        prompt: `${market}向けTikTok 9:16広告。POV、トレンド感、手元のクローズアップ、速いカット、読みやすい日本語字幕。韓国語は削除する。`,
      };
    }
    if (platform === "YouTube Shorts") {
      return {
        hook: `${category}を3ステップで分かりやすく見る。`,
        caption: [
          `0〜3秒：完成した使用イメージを先に見せる。`,
          `3〜8秒：${product}の特徴を1つ説明する。`,
          `8〜13秒：${benefit}につながるディテールを見せる。`,
          `13〜18秒：${cta}で締める。`,
        ].join("\n"),
        prompt: `${market}向けYouTube Shorts 9:16構成。ステップ形式で分かりやすく、商品アップ、字幕、最後のCTAカードを入れる。`,
      };
    }
    if (platform === "Threads") {
      return {
        hook: `${product}は、ふと気になってもう一度見たくなる商品です。`,
        caption: [`${benefit}。`, "長く説明するより、まず一つだけ伝わることが大切。", "あなたなら何を最初に聞きたいですか？"].join("\n\n"),
        prompt: `${market}向けThreads商品カード。商品写真、短い問いかけ、余白を中心にした会話しやすい構成。`,
      };
    }
    if (platform === "X") {
      return {
        hook: `${product}：${benefit}。`,
        caption: [`短く見るなら、ポイントは一つ。`, `${market}向けに伝わりやすい${category}として紹介します。`, cta].join("\n"),
        prompt: `${market}向けX投稿カード。商品を中心に、短いキーワード2つとリポストしやすい簡潔な構成。`,
      };
    }
  }

  if (language === "ms") {
    if (platform === "Facebook") {
      return {
        hook: `Apa perkara pertama yang anda mahu tahu sebelum mencuba ${product}?`,
        caption: [
          `${category} harian lebih mudah dipilih apabila mesejnya jelas dan dekat dengan rutin sebenar.`,
          `${product} membawa ${benefit} untuk pelanggan di ${market}.`,
          "Anda lebih melihat keselesaan, asal produk, harga atau cara penggunaan dahulu? Kongsi di komen.",
        ].join("\n\n"),
        prompt: `Iklan Facebook untuk ${market}. Fokus pada ${product}, suasana rutin harian, soalan komuniti, CTA komen atau pertanyaan. Buang teks Korea.`,
      };
    }
    if (platform === "Instagram") {
      return {
        hook: `Simpan idea ${category} ini untuk rutin anda.`,
        caption: [
          `Slide 1: ${product} sebagai visual utama.`,
          `Slide 2: suasana penggunaan harian.`,
          `Slide 3: ${benefit}.`,
          "Simpan atau kongsi dengan rakan yang suka produk Korea premium.",
        ].join("\n"),
        prompt: `Iklan Instagram 4:5 carousel untuk ${market}. Visual premium, produk jelas, ruang bersih, copy Bahasa Melayu pendek, sesuai untuk save dan share. Buang teks Korea.`,
      };
    }
    if (platform === "LinkedIn") {
      return {
        hook: `${product} untuk pembeli dan rakan pengedaran di ${market}.`,
        caption: [
          `${product} menggabungkan daya tarikan pengguna dengan maklumat yang mudah dinilai oleh pembeli.`,
          `Nilai pengguna: ${benefit}.`,
          "Nilai perniagaan: posisi produk jelas, semakan pembungkusan, dokumentasi, MOQ dan masa penghantaran.",
          "Untuk runcit, pengedaran atau kerjasama, hubungi kami.",
        ].join("\n\n"),
        prompt: `Kad produk LinkedIn B2B untuk ${market}. Paparkan ${product}, poin bukti pembeli, pengedaran, runcit, dokumentasi dan CTA kerjasama.`,
      };
    }
    if (platform === "TikTok") {
      return {
        hook: `POV: rutin harian terasa lebih kemas dengan ${product}.`,
        caption: [
          `0-3s: buka dengan masalah rutin yang mudah dikenali.`,
          `3-7s: tunjuk ${product} dalam tangan atau di meja.`,
          `7-12s: paparkan ${benefit} sebagai kapsyen pendek.`,
          "Akhiri dengan soalan: bahagian mana yang anda mahu cuba dahulu?",
        ].join("\n"),
        prompt: `Video TikTok 9:16 untuk ${market}. Gaya pencipta kandungan, potongan pantas, close-up produk, kapsyen Bahasa Melayu, CTA komen. Buang teks Korea.`,
      };
    }
    if (platform === "YouTube Shorts") {
      return {
        hook: `Tonton rutin ${category} ini dalam tiga langkah.`,
        caption: [
          `0-3s: tunjuk hasil atau suasana akhir dahulu.`,
          `3-8s: jelaskan satu ciri ${product}.`,
          `8-13s: close-up yang menyokong ${benefit}.`,
          `13-18s: tutup dengan ${cta}.`,
        ].join("\n"),
        prompt: `Storyboard YouTube Shorts 9:16 untuk ${market}. Urutan langkah, kapsyen jelas, close-up produk, rentak pendidikan dan kad CTA akhir.`,
      };
    }
    if (platform === "Threads") {
      return {
        hook: `${product} ialah butiran kecil yang orang mungkin perasan dua kali.`,
        caption: [`${benefit}.`, "Ringkas, jelas dan mudah ditanya.", "Apa perkara pertama yang anda mahu tahu?"].join("\n\n"),
        prompt: `Kad Threads ringkas untuk ${market}. Satu imej produk, satu soalan perbualan, ruang putih yang luas.`,
      };
    }
    if (platform === "X") {
      return {
        hook: `${product}: ${benefit}.`,
        caption: [`Satu produk Korea, satu sebab jelas untuk lihat lebih dekat.`, cta].join("\n"),
        prompt: `Kad X ringkas untuk ${market}. Produk dahulu, dua kata kunci tebal, visual mudah disiar semula.`,
      };
    }
  }

  if (language === "vi") {
    if (platform === "Facebook") {
      return {
        hook: `Trước khi thử ${product}, bạn muốn biết điều gì đầu tiên?`,
        caption: [
          `Một ${category} tốt cần dễ hiểu ngay từ lần nhìn đầu tiên.`,
          `${product} mang đến ${benefit} cho khách hàng tại ${market}.`,
          "Bạn quan tâm cảm giác sử dụng, nguồn gốc, giá hay cách dùng trước? Hãy bình luận cho chúng tôi biết.",
        ].join("\n\n"),
        prompt: `Ảnh quảng cáo Facebook cho ${market}. Làm nổi bật ${product}, bối cảnh đời sống, câu hỏi cộng đồng và CTA bình luận. Loại bỏ chữ Hàn.`,
      };
    }
    if (platform === "Instagram") {
      return {
        hook: `Lưu lại ý tưởng ${category} này cho lần mua tiếp theo.`,
        caption: [
          `Slide 1: ${product} là hình ảnh chính.`,
          `Slide 2: khoảnh khắc sử dụng hằng ngày.`,
          `Slide 3: ${benefit}.`,
          "Hãy lưu lại hoặc chia sẻ với người thích sản phẩm Hàn Quốc tinh tế.",
        ].join("\n"),
        prompt: `Ảnh bìa carousel Instagram 4:5 cho ${market}. Sản phẩm rõ, ánh sáng cao cấp, khoảng trắng sạch, chữ tiếng Việt ngắn, dễ lưu và chia sẻ. Loại bỏ chữ Hàn.`,
      };
    }
    if (platform === "LinkedIn") {
      return {
        hook: `${product} dành cho nhà phân phối và đối tác bán lẻ tại ${market}.`,
        caption: [
          `${product} kết nối sức hút với người tiêu dùng và thông tin giúp người mua đánh giá nhanh.`,
          `Giá trị tiêu dùng: ${benefit}.`,
          "Giá trị B2B: định vị rõ, thông tin bao bì, chứng từ, MOQ và thời gian giao hàng dễ trao đổi.",
          "Liên hệ để thảo luận phân phối, bán lẻ hoặc hợp tác.",
        ].join("\n\n"),
        prompt: `Thẻ sản phẩm LinkedIn B2B cho ${market}. Hiển thị ${product}, điểm tin cậy cho người mua, phân phối, bán lẻ, chứng từ và CTA hợp tác.`,
      };
    }
    if (platform === "TikTok") {
      return {
        hook: `POV: routine hằng ngày gọn hơn nhờ ${product}.`,
        caption: [
          `0-3s: mở đầu bằng vấn đề quen thuộc trong routine.`,
          `3-7s: quay cận cảnh ${product} trên tay.`,
          `7-12s: đặt ${benefit} thành caption ngắn.`,
          "Kết thúc bằng câu hỏi: bạn muốn thử phần nào trước?",
        ].join("\n"),
        prompt: `Video TikTok 9:16 cho ${market}. Phong cách creator, cắt nhanh, cận cảnh sản phẩm, caption tiếng Việt dễ đọc, CTA bình luận. Loại bỏ chữ Hàn.`,
      };
    }
    if (platform === "YouTube Shorts") {
      return {
        hook: `Xem ${category} này qua 3 bước rõ ràng.`,
        caption: [
          `0-3s: cho thấy kết quả hoặc cảm giác hoàn thiện trước.`,
          `3-8s: giải thích một điểm của ${product}.`,
          `8-13s: cận cảnh chi tiết liên quan đến ${benefit}.`,
          `13-18s: kết thúc bằng ${cta}.`,
        ].join("\n"),
        prompt: `Storyboard YouTube Shorts 9:16 cho ${market}. Nhịp giáo dục, từng bước rõ ràng, cận cảnh sản phẩm, caption tiếng Việt và end card CTA.`,
      };
    }
    if (platform === "Threads") {
      return {
        hook: `${product} là kiểu chi tiết khiến người ta muốn nhìn lại lần nữa.`,
        caption: [`${benefit}.`, "Ngắn gọn, dễ hiểu và dễ hỏi thêm.", "Bạn muốn biết điều gì đầu tiên?"].join("\n\n"),
        prompt: `Thẻ Threads tối giản cho ${market}. Một ảnh sản phẩm, một câu hỏi trò chuyện, nhiều khoảng trắng.`,
      };
    }
    if (platform === "X") {
      return {
        hook: `${product}: ${benefit}.`,
        caption: [`Một sản phẩm Hàn Quốc, một lý do rõ ràng để xem kỹ hơn.`, cta].join("\n"),
        prompt: `Thẻ X gọn cho ${market}. Sản phẩm là trung tâm, hai từ khóa đậm, bố cục dễ đăng lại.`,
      };
    }
  }

  if (language === "th") {
    if (platform === "Facebook") {
      return {
        hook: `ก่อนลอง ${product} คุณอยากรู้เรื่องไหนก่อน?`,
        caption: [
          `${category} ที่ดีควรเข้าใจง่ายตั้งแต่เห็นครั้งแรก และใกล้กับการใช้จริงในชีวิตประจำวัน`,
          `${product} มอบ ${benefit} ให้ลูกค้าใน${market}`,
          "คุณดูเรื่องความรู้สึกหลังใช้ แหล่งที่มา ราคา หรือวิธีใช้ก่อน? คอมเมนต์บอกเราได้เลย",
        ].join("\n\n"),
        prompt: `ภาพโฆษณา Facebook สำหรับ${market} เน้น ${product} ฉากใช้จริง คำถามชวนคอมเมนต์ และ CTA สอบถาม ลบข้อความเกาหลี`,
      };
    }
    if (platform === "Instagram") {
      return {
        hook: `บันทึกไอเดีย ${category} นี้ไว้สำหรับครั้งหน้า`,
        caption: [
          `สไลด์ 1: ให้ ${product} เป็นภาพหลัก`,
          `สไลด์ 2: ช่วงเวลาการใช้งานในชีวิตประจำวัน`,
          `สไลด์ 3: ${benefit}`,
          "บันทึกหรือแชร์ให้คนที่ชอบสินค้าพรีเมียมจากเกาหลี",
        ].join("\n"),
        prompt: `ภาพปก Instagram carousel 4:5 สำหรับ${market} สินค้าเด่น แสงพรีเมียม พื้นที่ว่างสะอาด ข้อความไทยสั้น อ่านง่าย เหมาะกับการบันทึกและแชร์ ลบข้อความเกาหลี`,
      };
    }
    if (platform === "LinkedIn") {
      return {
        hook: `${product} สำหรับผู้ซื้อ ผู้จัดจำหน่าย และพาร์ทเนอร์ค้าปลีกใน${market}`,
        caption: [
          `${product} เชื่อมจุดขายสำหรับผู้บริโภคเข้ากับข้อมูลที่ผู้ซื้อใช้พิจารณาได้ง่าย`,
          `คุณค่าต่อผู้บริโภค: ${benefit}`,
          "คุณค่าทางธุรกิจ: การวางตำแหน่งสินค้า บรรจุภัณฑ์ เอกสาร MOQ และระยะเวลาจัดส่งที่ตรวจสอบได้",
          "ติดต่อเราเพื่อหารือเรื่องค้าปลีก การจัดจำหน่าย หรือพาร์ทเนอร์",
        ].join("\n\n"),
        prompt: `การ์ดสินค้า LinkedIn B2B สำหรับ${market} แสดง ${product} จุดพิสูจน์สำหรับผู้ซื้อ การจัดจำหน่าย ค้าปลีก เอกสาร และ CTA พาร์ทเนอร์`,
      };
    }
    if (platform === "TikTok") {
      return {
        hook: `POV: รูทีนประจำวันดูลงตัวขึ้นด้วย ${product}`,
        caption: [
          `0-3s: เปิดด้วยปัญหารูทีนที่คนเข้าใจทันที`,
          `3-7s: โชว์ ${product} แบบใกล้มือหรือบนโต๊ะ`,
          `7-12s: ใส่แคปชันสั้นว่า ${benefit}`,
          "ปิดท้ายด้วยคำถาม: คุณอยากลองฉากไหนก่อน?",
        ].join("\n"),
        prompt: `วิดีโอ TikTok 9:16 สำหรับ${market} สไตล์ครีเอเตอร์ ตัดต่อเร็ว close-up สินค้า แคปชันไทยอ่านง่าย CTA คอมเมนต์ ลบข้อความเกาหลี`,
      };
    }
    if (platform === "YouTube Shorts") {
      return {
        hook: `ดู ${category} นี้แบบเข้าใจง่ายใน 3 ขั้นตอน`,
        caption: [
          `0-3s: เปิดด้วยภาพผลลัพธ์หรือความรู้สึกหลังใช้`,
          `3-8s: อธิบายจุดเด่นหนึ่งข้อของ ${product}`,
          `8-13s: โชว์รายละเอียดที่เชื่อมกับ ${benefit}`,
          `13-18s: ปิดด้วย ${cta}`,
        ].join("\n"),
        prompt: `Storyboard YouTube Shorts 9:16 สำหรับ${market} ลำดับขั้นตอนชัดเจน แคปชันไทย product close-up และ end card CTA`,
      };
    }
    if (platform === "Threads") {
      return {
        hook: `${product} เป็นรายละเอียดเล็กๆ ที่ทำให้อยากมองซ้ำ`,
        caption: [`${benefit}`, "สั้น เข้าใจง่าย และชวนถามต่อ", "คุณอยากรู้เรื่องไหนก่อน?"].join("\n\n"),
        prompt: `การ์ด Threads เรียบง่ายสำหรับ${market} ภาพสินค้า 1 ภาพ คำถามสั้น และพื้นที่ว่างเยอะ`,
      };
    }
    if (platform === "X") {
      return {
        hook: `${product}: ${benefit}`,
        caption: [`สินค้าเกาหลีหนึ่งชิ้น เหตุผลชัดเจนหนึ่งข้อที่ควรดูต่อ`, cta].join("\n"),
        prompt: `การ์ด X แบบสั้นสำหรับ${market} สินค้าเป็นจุดเด่น คีย์เวิร์ดหนา 2 จุด โครงสร้างเหมาะกับการรีโพสต์`,
      };
    }
  }

  return null;
}

function buildKoreanWorkingDraft(
  platform: string,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe
): Pick<SocialDraft, "koreanHook" | "koreanCaption" | "koreanVisualPrompt"> {
  const product = source.productName || "이 제품";
  const benefit = source.benefits[0] || source.lead || "매일 쓰기 좋은 제품 경험";
  const cta =
    settings.brandGuide.defaultCta && hasHangul(settings.brandGuide.defaultCta)
      ? settings.brandGuide.defaultCta
      : "자세히 보기";
  const intentEnding =
    recipe.intent === "comment"
      ? "여러분은 제품을 고를 때 어떤 점을 가장 먼저 보시나요? 댓글로 알려주세요."
      : recipe.intent === "share"
        ? "함께 쓰면 좋을 사람에게 저장하거나 공유해 주세요."
        : recipe.intent === "trend"
          ? "요즘 루틴에 자연스럽게 더하고 싶은 제품으로 기억해 주세요."
          : recipe.intent === "boast"
            ? "한국 제품의 단정한 품질감을 자신 있게 보여줍니다."
            : recipe.intent === "buyer"
              ? "파트너십이나 유통 문의가 필요하다면 지금 연결해 주세요."
              : "비슷한 순간을 경험한 적 있다면 댓글로 남겨주세요.";
  const toneLead =
    recipe.tone === "emotional"
      ? "하루의 작은 루틴이 기분까지 바꿔줄 때가 있습니다."
      : recipe.tone === "empathy"
        ? "매일 쓰는 제품일수록 작은 불편도 오래 기억됩니다."
        : recipe.tone === "proud"
          ? "한국 제품이 가진 섬세한 완성도를 더 분명하게 보여줄 시간입니다."
          : recipe.tone === "trend"
            ? "짧게 보고, 바로 이해하고, 저장하고 싶은 포인트만 담았습니다."
            : "제품 가치와 신뢰 정보를 한눈에 이해할 수 있도록 정리했습니다.";

  return buildPlatformKoreanDraft({
    platform,
    product,
    benefit,
    cta,
    intentEnding,
    toneLead,
    recipe,
  });
}

function localizeWorkingDraft(
  platform: string,
  draft: SocialDraft,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe
): SocialDraft {
  const language = publishLanguage(settings);
  if (language === "ko") {
    return applyShortformVideoScenes(platform, {
      ...draft,
      hook: draft.koreanHook || draft.hook,
      caption: draft.koreanCaption || draft.caption,
      visualPrompt: draft.koreanVisualPrompt || draft.visualPrompt,
      hashtags: localizedHashtags(platform, source, settings),
      schedule: localizedSchedule(platform, settings),
      contentLanguage: "ko",
    }, source, settings, recipe);
  }

  const product = publicProduct(source, settings, language);
  const market = publicMarket(settings, language);
  const category = publicCategory(source, settings, language);
  const benefit = publicBenefit(source, settings, language);
  const configuredCta = compactText(settings.brandGuide.defaultCta || "");
  const localizedCta =
    language === "ja"
      ? "詳しく見る"
      : language === "ms"
        ? "Ketahui lebih lanjut"
        : language === "vi"
          ? "Tìm hiểu thêm"
          : language === "id"
            ? "Lihat selengkapnya"
            : language === "zh"
              ? "了解更多"
              : language === "th"
                ? "ดูเพิ่มเติม"
                : language === "de"
                  ? "Mehr erfahren"
                  : language === "ar"
                    ? "اكتشف المزيد"
                    : "Learn more";
  const cta = language === "en" && configuredCta && !hasHangul(configuredCta)
    ? configuredCta
    : localizedCta;
  const englishPlatformDraft = buildEnglishPlatformDraft({
    platform,
    product,
    market,
    category,
    benefit,
    cta,
    recipe,
  });
  const nonEnglishPlatformDraft = buildLocalizedPlatformDraft({
    language,
    platform,
    product,
    market,
    category,
    benefit,
    cta,
  });

  if (nonEnglishPlatformDraft) {
    return applyShortformVideoScenes(platform, {
      ...draft,
      hook: nonEnglishPlatformDraft.hook,
      caption: nonEnglishPlatformDraft.caption,
      hashtags: localizedHashtags(platform, source, settings),
      visualPrompt: nonEnglishPlatformDraft.prompt,
      schedule: localizedSchedule(platform, settings),
      contentLanguage: language,
    }, source, settings, recipe);
  }

  const localized: Record<PublishLanguage, { hook: string; caption: string; prompt: string }> = {
    en: englishPlatformDraft,
    ja: {
      hook:
        recipe.intent === "comment"
          ? `${product}で、最初に気になるポイントはどこですか？`
          : `${category}に、韓国発の上質な選択を。`,
      caption: [
        "毎日の小さな選択が、使い心地の印象を変えることがあります。",
        `${product}は、${market}のお客様に${benefit}を届けるための韓国発アイテムです。清潔感のある第一印象と、手に取りたくなる分かりやすさを大切にしました。`,
        recipe.intent === "comment"
          ? "新しい商品を選ぶとき、あなたが一番大切にするポイントは何ですか？コメントで教えてください。"
          : recipe.intent === "share"
            ? "気になる方は保存して、商品選びの参考にしてください。"
            : recipe.intent === "buyer"
              ? "小売・流通・パートナーシップに関するお問い合わせをお待ちしています。"
              : cta,
      ].join("\n\n"),
      prompt: `${market}向けの${platform}広告画像を作成。${product}を主役にし、${benefit}が伝わる短い日本語コピーを配置。韓国語テキストは削除または自然に隠し、余白、清潔感、上質なライティングを重視する。`,
    },
    ms: {
      hook:
        recipe.intent === "comment"
          ? `Apa perkara pertama yang anda mahu tahu tentang ${product}?`
          : `${category} yang terasa lebih yakin setiap hari.`,
      caption: [
        "Pilihan kecil dalam rutin harian boleh memberi rasa yang berbeza.",
        `${product} membawa ${benefit} untuk pelanggan di ${market}, dengan visual yang bersih dan mesej yang mudah difahami.`,
        recipe.intent === "comment"
          ? "Sebelum mencuba produk baharu, apakah perkara yang paling anda lihat dahulu? Kongsi di komen."
          : recipe.intent === "share"
            ? "Simpan untuk rujukan anda, atau kongsi dengan seseorang yang mungkin menyukainya."
            : recipe.intent === "buyer"
              ? "Untuk pertanyaan runcit, pengedaran atau kerjasama, hubungi kami."
              : cta,
      ].join("\n\n"),
      prompt: `Hasilkan visual iklan ${platform} premium untuk ${market}. Letakkan ${product} sebagai fokus utama, tonjolkan ${benefit}, guna pencahayaan lembut, ruang kosong yang bersih dan teks overlay Bahasa Melayu yang ringkas. Buang teks Korea sebelum diterbitkan.`,
    },
    vi: {
      hook: recipe.intent === "comment" ? `Bạn chú ý điều gì đầu tiên ở ${product}?` : `${category} đáng tin cậy hơn mỗi ngày.`,
      caption: `${product} mang đến ${benefit} cho khách hàng tại ${market}.\n\nBạn thường quan tâm điều gì nhất trước khi thử một sản phẩm mới? Hãy chia sẻ trong phần bình luận.\n\n${cta}`,
      prompt: `Tạo hình ảnh quảng cáo ${platform} cao cấp cho ${market}. Làm nổi bật ${product}, truyền tải ${benefit}, dùng bố cục sạch và chữ tiếng Việt ngắn gọn. Loại bỏ chữ Hàn trước khi đăng.`,
    },
    id: {
      hook: recipe.intent === "comment" ? `Apa yang paling Anda perhatikan dari ${product}?` : `${category} yang lebih meyakinkan setiap hari.`,
      caption: `${product} menghadirkan ${benefit} untuk pelanggan di ${market}.\n\nApa hal terpenting sebelum Anda mencoba produk baru? Tulis di komentar.\n\n${cta}`,
      prompt: `Buat visual iklan ${platform} premium untuk ${market}. Fokus pada ${product}, tampilkan ${benefit}, gunakan ruang bersih dan copy Bahasa Indonesia yang singkat. Hapus teks Korea sebelum diposting.`,
    },
    zh: {
      hook: recipe.intent === "comment" ? `你最想先了解${product}的哪一点？` : `更值得信赖的${category}选择。`,
      caption: `${product}为${market}消费者带来${benefit}。\n\n尝试新产品前，你最重视什么？欢迎留言分享。\n\n${cta}`,
      prompt: `为${market}制作${platform}高质感广告图。突出${product}，表达${benefit}，使用干净留白和简短中文文案。发布前去除韩文文字。`,
    },
    th: {
      hook: recipe.intent === "comment" ? `คุณอยากรู้เรื่องใดเกี่ยวกับ ${product} ก่อนเป็นอย่างแรก?` : `${category} ที่มั่นใจได้มากขึ้นในทุกวัน`,
      caption: `${product} มอบ ${benefit} ให้ลูกค้าใน${market}\n\nก่อนลองสินค้าใหม่ คุณให้ความสำคัญกับเรื่องใดมากที่สุด? คอมเมนต์บอกเราได้เลย\n\n${cta}`,
      prompt: `สร้างภาพโฆษณา ${platform} ระดับพรีเมียมสำหรับ${market} ให้ ${product} เป็นจุดเด่น สื่อสาร ${benefit} ใช้พื้นที่ว่างสะอาดและข้อความภาษาไทยสั้นๆ ลบข้อความภาษาเกาหลีก่อนโพสต์`,
    },
    de: {
      hook: recipe.intent === "comment" ? `Was würden Sie an ${product} zuerst beachten?` : `${category} mit mehr Vertrauen im Alltag.`,
      caption: `${product} bringt ${benefit} für Kundinnen und Kunden in ${market}.\n\nWorauf achten Sie zuerst, bevor Sie ein neues Produkt ausprobieren? Schreiben Sie es in die Kommentare.\n\n${cta}`,
      prompt: `Erstelle ein hochwertiges ${platform}-Werbebild für ${market}. ${product} steht im Mittelpunkt, ${benefit} wird klar sichtbar, mit sauberem Layout und kurzer deutscher Copy. Koreanische Texte entfernen.`,
    },
    ar: {
      hook: recipe.intent === "comment" ? `ما أول ما تود معرفته عن ${product}؟` : `${category} بثقة أكبر كل يوم.`,
      caption: `${product} يقدم ${benefit} للعملاء في ${market}.\n\nما أهم ما تبحث عنه قبل تجربة منتج جديد؟ شاركنا في التعليقات.\n\n${cta}`,
      prompt: `أنشئ صورة إعلانية فاخرة لمنصة ${platform} في ${market}. اجعل ${product} محور الصورة، وابرز ${benefit} مع مساحة نظيفة ونص عربي قصير. أزل أي نص كوري قبل النشر.`,
    },
    ko: {
      hook: draft.koreanHook || draft.hook,
      caption: draft.koreanCaption || draft.caption,
      prompt: draft.koreanVisualPrompt || draft.visualPrompt,
    },
  };

  const next = localized[language] || localized.en;
  return applyShortformVideoScenes(platform, {
    ...draft,
    hook: next.hook,
    caption: next.caption,
    hashtags: localizedHashtags(platform, source, settings),
    visualPrompt: next.prompt,
    schedule: localizedSchedule(platform, settings),
    contentLanguage: language,
  }, source, settings, recipe);
}

function isLegacyPlatformNeutralDraft(draft: SocialDraft) {
  const text = `${draft.koreanHook || ""}\n${draft.koreanCaption || ""}`;
  return /매력을 한 장면|하루의 작은 루틴|첫 화면에서 바로 이해|과장된 표현보다/.test(text);
}

function getEditableDraft(
  draft: SocialDraft,
  platform: string,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe
): SocialDraft {
  const shouldRefresh =
    !draft.koreanHook || !draft.koreanCaption || isLegacyPlatformNeutralDraft(draft);
  const working = shouldRefresh
    ? buildKoreanWorkingDraft(platform, source, settings, recipe)
    : {};
  return {
    ...draft,
    hook: working.koreanHook || draft.koreanHook || draft.hook,
    caption: working.koreanCaption || draft.koreanCaption || draft.caption,
    visualPrompt: working.koreanVisualPrompt || draft.koreanVisualPrompt || draft.visualPrompt,
  };
}

function getPublishDraft(
  platform: string,
  draft: SocialDraft,
  source: DetailSource | null,
  settings: KexportSettings,
  recipe: SocialRecipe,
  projectId: string
) {
  const detailSource = source || buildFallbackSource(settings, projectId);
  const localized = localizeWorkingDraft(platform, draft, detailSource, settings, recipe);
  return sanitizePublishDraft(platform, localized, localized, detailSource, settings);
}

function removeHangul(value: string) {
  return value
    .replace(/[\uac00-\ud7af]+/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizePublishText(value: string) {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function choosePublishText(value: unknown, fallback: string, backup: string, language: PublishLanguage) {
  const current = normalizePublishText(typeof value === "string" ? value : "");
  if (language === "ko") return current || fallback || backup;
  if (current && !hasHangul(current)) return current;
  if (fallback && !hasHangul(fallback)) return fallback;
  const cleaned = removeHangul(current || fallback || "");
  return cleaned || backup;
}

function hasPlatformSignature(platform: string, draft: SocialDraft) {
  const text = `${draft.hook}\n${draft.caption}\n${draft.visualPrompt}`;
  return (PLATFORM_SIGNAL_PATTERNS[platform] || PLATFORM_SIGNAL_PATTERNS.Facebook).test(text);
}

function enforcePlatformDraftShape(platform: string, draft: SocialDraft, fallback: SocialDraft) {
  if (hasPlatformSignature(platform, draft)) return draft;
  return {
    ...draft,
    hook: fallback.hook,
    caption: fallback.caption,
    visualPrompt: fallback.visualPrompt,
    hashtags: fallback.hashtags || draft.hashtags,
    schedule: fallback.schedule || draft.schedule,
  };
}

function sanitizePublishDraft(
  platform: string,
  draft: Partial<SocialDraft>,
  fallback: SocialDraft,
  source: DetailSource,
  settings: KexportSettings
): SocialDraft {
  const language = publishLanguage(settings);
  if (language === "ko") {
    return {
      ...fallback,
      ...draft,
      contentLanguage: "ko",
    };
  }

  const backupHook =
    language === "en"
      ? "Discover a cleaner daily product routine."
      : localizeWorkingDraft(platform, fallback, source, { ...settings, projectDefaults: settings.projectDefaults }, getRecipeForPlatform(platform)).hook;
  const backupCaption =
    language === "en"
      ? "A simple product moment, made easy to understand and ready to share."
      : localizeWorkingDraft(platform, fallback, source, { ...settings, projectDefaults: settings.projectDefaults }, getRecipeForPlatform(platform)).caption;
  const backupPrompt =
    language === "en"
      ? "Create a premium social advertisement with the product as the clear hero, clean lighting, and short local-language overlay copy."
      : localizeWorkingDraft(platform, fallback, source, { ...settings, projectDefaults: settings.projectDefaults }, getRecipeForPlatform(platform)).visualPrompt;

  const next = {
    ...fallback,
    ...draft,
    hook: choosePublishText(draft.hook, fallback.hook, backupHook, language),
    caption: choosePublishText(draft.caption, fallback.caption, backupCaption, language),
    hashtags: choosePublishText(draft.hashtags, fallback.hashtags, localizedHashtags(platform, source, settings), language),
    visualPrompt: choosePublishText(draft.visualPrompt, fallback.visualPrompt, backupPrompt, language),
    schedule: choosePublishText(draft.schedule, fallback.schedule, localizedSchedule(platform, settings), language),
    contentLanguage: language,
  };
  return enforcePlatformDraftShape(platform, next, fallback);
}

async function requestAiSocialDraft({
  platform,
  draft,
  source,
  settings,
  recipe,
  fallbackPublishDraft,
}: {
  platform: string;
  draft: SocialDraft;
  source: DetailSource;
  settings: KexportSettings;
  recipe: SocialRecipe;
  fallbackPublishDraft: SocialDraft;
}) {
  const response = await fetch("/api/ai-social-copy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      platform,
      platformBestPractice: platformPracticeBrief(platform),
      platformOutputContract: platformOutputContract(platform),
      targetLanguage: settings.projectDefaults.contentLanguage,
      targetCountry: publicMarket(settings),
      contentIntent: findIntent(recipe.intent).label,
      contentTone: findTone(recipe.tone).label,
      productName: publicProduct(source, settings),
      category: publicCategory(source, settings),
      benefits: source.benefits,
      koreanWorkingDraft: {
        hook: draft.koreanHook || draft.hook,
        caption: draft.koreanCaption || draft.caption,
        visualPrompt: draft.koreanVisualPrompt || draft.visualPrompt,
      },
      fallbackPublishDraft,
    }),
  });

  if (!response.ok) return null;
  const payload = await response.json().catch(() => null);
  const next = payload?.draft as Partial<SocialDraft> | undefined;
  if (!next?.hook || !next?.caption) return null;

  return applyShortformVideoScenes(
    platform,
    sanitizePublishDraft(
      platform,
      {
        hook: next.hook || fallbackPublishDraft.hook,
        caption: next.caption || fallbackPublishDraft.caption,
        hashtags: next.hashtags || fallbackPublishDraft.hashtags,
        visualPrompt: next.visualPrompt || fallbackPublishDraft.visualPrompt,
        schedule: next.schedule || fallbackPublishDraft.schedule,
        koreanHook: draft.koreanHook,
        koreanCaption: draft.koreanCaption,
        koreanVisualPrompt: draft.koreanVisualPrompt,
      },
      fallbackPublishDraft,
      source,
      settings
    ),
    source,
    settings,
    recipe,
    true
  );
}

function draftFromDetail(
  platform: string,
  source: DetailSource,
  settings: KexportSettings,
  recipe: SocialRecipe = getRecipeForPlatform(platform)
): SocialDraft {
  const working = buildKoreanWorkingDraft(platform, source, settings, recipe);
  const draft: SocialDraft = {
    hook: working.koreanHook || "",
    caption: working.koreanCaption || "",
    hashtags: localizedHashtags(platform, source, settings),
    visualPrompt: working.koreanVisualPrompt || "",
    schedule: localizedSchedule(platform, settings),
    ...working,
  };
  const localized = localizeWorkingDraft(platform, draft, source, settings, recipe);
  return applyShortformVideoScenes(
    platform,
    sanitizePublishDraft(platform, localized, localized, source, settings),
    source,
    settings,
    recipe,
    true
  );
}

export default function SocialPlannerPage() {
  const [projectId, setProjectId] = useState(DEFAULT_RESULT_PROJECT_ID);
  const [projectOptions, setProjectOptions] = useState<ResultProjectOption[]>([]);
  const [settings, setSettings] = useState<KexportSettings>(DEFAULT_SETTINGS);
  const [drafts, setDrafts] = useState<Record<string, SocialDraft>>({});
  const [source, setSource] = useState<DetailSource | null>(null);
  const [sourceStatus, setSourceStatus] = useState("상세페이지 저장본을 아직 연결하지 않았습니다.");
  const [generating, setGenerating] = useState(false);
  const [generatingPlatform, setGeneratingPlatform] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedPlatform, setSavedPlatform] = useState<string | null>(null);
  const [channelModes, setChannelModes] = useState<Record<string, ChannelMode>>({});
  const [channelRecipes, setChannelRecipes] = useState<Record<string, SocialRecipe>>({});
  const [hydrated, setHydrated] = useState(false);
  const [qualityGateNotice, setQualityGateNotice] = useState("");

  useEffect(() => {
    const loaded = getKexportSettings();
    const queryProjectId = new URLSearchParams(window.location.search).get("project");
    const initialProjectId = queryProjectId || getActiveResultProjectId();
    setSettings(loaded);
    setProjectId(initialProjectId);
    setActiveResultProjectId(initialProjectId);
    setProjectOptions(getResultProjectOptions(loaded));
    setDrafts({
      ...defaultDrafts(loaded.social.platforms),
      ...readProjectSocialDrafts(initialProjectId),
    });
    setHydrated(true);
  }, []);

  useEffect(() => {
    const handleSettings = () => {
      const next = getKexportSettings();
      setSettings(next);
      setProjectOptions(getResultProjectOptions(next));
      setDrafts((current) => ({
        ...defaultDrafts(next.social.platforms),
        ...readProjectSocialDrafts(projectId),
        ...current,
      }));
    };
    window.addEventListener("kexport:settings-updated", handleSettings);
    return () => window.removeEventListener("kexport:settings-updated", handleSettings);
  }, [projectId]);

  const selectedPlatforms = useMemo(() => {
    const values = settings.social.platforms.length
      ? settings.social.platforms
      : [...SOCIAL_PLATFORMS];
    return values.filter((platform) => CHANNELS[platform]);
  }, [settings.social.platforms]);

  const selectedProject = useMemo(
    () => projectOptions.find((project) => project.id === projectId),
    [projectOptions, projectId]
  );

  const changeProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setActiveResultProjectId(nextProjectId);
    setDrafts({
      ...defaultDrafts(settings.social.platforms),
      ...readProjectSocialDrafts(nextProjectId),
    });
    setSource(null);
    setSourceStatus("선택한 프로젝트의 상세페이지 저장본을 연결하지 않았습니다.");
    const nextUrl = `${window.location.pathname}?project=${encodeURIComponent(nextProjectId)}`;
    window.history.replaceState(null, "", nextUrl);
  };

  const updateDraft = (platform: string, patch: Partial<SocialDraft>) => {
    setDrafts((current) => ({
      ...current,
      [platform]: {
        ...(current[platform] || CHANNELS[platform]?.defaults || CHANNELS.Facebook.defaults),
        ...patch,
      },
    }));
    setSaved(false);
    setSavedPlatform(null);
  };

  const setChannelMode = (platform: string, mode: ChannelMode) => {
    setChannelModes((current) => ({ ...current, [platform]: mode }));
  };

  const startChannelEdit = (platform: string) => {
    const draft = drafts[platform] || CHANNELS[platform]?.defaults || CHANNELS.Facebook.defaults;
    const detailSource = source || buildFallbackSource(settings, projectId);
    const recipe = getRecipeForPlatform(platform, channelRecipes);
    const working = buildKoreanWorkingDraft(platform, detailSource, settings, recipe);
    const shouldRefresh =
      !draft.koreanHook || !draft.koreanCaption || isLegacyPlatformNeutralDraft(draft);
    setDrafts((current) => ({
      ...current,
      [platform]: {
        ...draft,
        koreanHook: shouldRefresh ? working.koreanHook : draft.koreanHook || working.koreanHook,
        koreanCaption: shouldRefresh ? working.koreanCaption : draft.koreanCaption || working.koreanCaption,
        koreanVisualPrompt: shouldRefresh
          ? working.koreanVisualPrompt
          : draft.koreanVisualPrompt || working.koreanVisualPrompt,
      },
    }));
    setChannelMode(platform, "edit");
  };

  const updateChannelRecipe = (platform: string, patch: Partial<SocialRecipe>) => {
    setChannelRecipes((current) => ({
      ...current,
      [platform]: {
        ...getRecipeForPlatform(platform, current),
        ...patch,
      },
    }));
    setSaved(false);
    setSavedPlatform(null);
  };

  const runSocialQualityGate = (
    platform: string,
    draft: SocialDraft,
    alertOnBlock = false
  ) => {
    const currentSettings = getKexportSettings();
    const input = getProjectInput(projectId, currentSettings);
    const extracts = getProjectExtracts(projectId);
    const issues = validateSocialQualityGate({
      platform,
      draft,
      targetLanguage: currentSettings.projectDefaults.contentLanguage,
      input,
      extracts,
    });
    const message = formatQualityGateIssues(issues);
    setQualityGateNotice(message);
    const blocked = hasBlockingQualityIssues(issues);
    if (blocked && alertOnBlock) {
      window.alert(`SNS 품질 게이트가 저장을 차단했습니다.\n\n${message}`);
    }
    return { blocked, issues, message };
  };

  const saveChannel = async (platform: string) => {
    const draft = drafts[platform] || CHANNELS[platform]?.defaults || CHANNELS.Facebook.defaults;
    setGeneratingPlatform(platform);
    try {
      const publishDraft = await finalizeChannelDraft(platform, draft);
      if (runSocialQualityGate(platform, publishDraft, true).blocked) {
        return;
      }
      const persisted = readProjectSocialDrafts(projectId);
      saveProjectSocialDrafts(projectId, {
        ...persisted,
        [platform]: publishDraft,
      });
      setDrafts((current) => ({ ...current, [platform]: publishDraft }));
      setChannelMode(platform, "view");
      setSaved(false);
      setSavedPlatform(platform);
      window.setTimeout(() => setSavedPlatform(null), 1600);
    } finally {
      setGeneratingPlatform(null);
    }
  };

  const getDetailSourceForGeneration = async () => {
    const detailSource = await buildDetailSource(settings, projectId);
    if (detailSource) return detailSource;
    return buildFallbackSource(settings, projectId);
  };

  const finalizeChannelDraft = async (platform: string, draft: SocialDraft) => {
    const detailSource = await getDetailSourceForGeneration();
    const recipe = getRecipeForPlatform(platform, channelRecipes);
    const fallbackPublishDraft = getPublishDraft(
      platform,
      draft,
      detailSource,
      settings,
      recipe,
      projectId
    );
    const aiDraft = await requestAiSocialDraft({
      platform,
      draft,
      source: detailSource,
      settings,
      recipe,
      fallbackPublishDraft,
    }).catch(() => null);
    setSource(detailSource);
    return aiDraft || fallbackPublishDraft;
  };

  const showChannelPreview = async (platform: string) => {
    const draft = drafts[platform] || CHANNELS[platform]?.defaults || CHANNELS.Facebook.defaults;
    setGeneratingPlatform(platform);
    try {
      const publishDraft = await finalizeChannelDraft(platform, draft);
      setDrafts((current) => ({ ...current, [platform]: publishDraft }));
      setChannelMode(platform, "view");
    } finally {
      setGeneratingPlatform(null);
    }
  };

  const generateChannelDraft = async (platform: string) => {
    setGeneratingPlatform(platform);
    setSourceStatus(`${platform}용 SNS 카피와 이미지 프롬프트를 자동 작성하는 중입니다.`);
    try {
      const detailSource = await getDetailSourceForGeneration();
      const recipe = getRecipeForPlatform(platform, channelRecipes);
      const generatedBase = draftFromDetail(platform, detailSource, settings, recipe);
      const generated =
        (await requestAiSocialDraft({
          platform,
          draft: generatedBase,
          source: detailSource,
          settings,
          recipe,
          fallbackPublishDraft: generatedBase,
        }).catch(() => null)) || generatedBase;
      setSource(detailSource);
      setDrafts((current) => ({ ...current, [platform]: generated }));
      setChannelMode(platform, "view");
      setSourceStatus(
        `${platform} 콘텐츠를 ${findIntent(recipe.intent).label} / ${findTone(recipe.tone).label} 기준으로 생성했습니다.`
      );
    } catch (error) {
      setSourceStatus(
        error instanceof Error
          ? error.message
          : `${platform} 콘텐츠 자동 작성 중 오류가 발생했습니다.`
      );
    } finally {
      setGeneratingPlatform(null);
    }
  };

  const generateFromDetailPage = async () => {
    setGenerating(true);
    setSourceStatus("상세페이지 이미지와 카피를 분석하는 중입니다.");
    try {
      const detailSource = await buildDetailSource(settings, projectId);
      if (!detailSource) {
        setSource(null);
        setSourceStatus("저장된 상세페이지 결과가 없습니다. 먼저 상세페이지 편집 화면에서 저장해 주세요.");
        return;
      }

      const generated = Object.fromEntries(
        await Promise.all(
          selectedPlatforms.map(async (platform) => {
            const recipe = getRecipeForPlatform(platform, channelRecipes);
            const baseDraft = draftFromDetail(
            platform,
            detailSource,
            settings,
              recipe
            );
            const aiDraft = await requestAiSocialDraft({
              platform,
              draft: baseDraft,
              source: detailSource,
              settings,
              recipe,
              fallbackPublishDraft: baseDraft,
            }).catch(() => null);
            return [platform, aiDraft || baseDraft] as const;
          })
        )
      ) as Record<string, SocialDraft>;
      const gateResults = Object.entries(generated).map(([platform, draft]) => ({
        platform,
        gate: runSocialQualityGate(platform, draft),
      }));
      const blocked = gateResults.filter((item) => item.gate.blocked);

      setSource(detailSource);
      setDrafts((current) => ({ ...current, ...generated }));
      if (blocked.length > 0) {
        setSourceStatus(
          `SNS 품질 게이트가 ${blocked.map((item) => item.platform).join(", ")} 저장을 차단했습니다. 화면에서 내용을 수정한 뒤 채널별로 저장하세요.`
        );
        setQualityGateNotice(
          blocked.map((item) => `[${item.platform}]\n${item.gate.message}`).join("\n\n")
        );
        return;
      }
      saveProjectSocialDrafts(projectId, { ...drafts, ...generated });
      setSourceStatus(
        `${detailSource.projectId} 상세페이지에서 이미지 ${detailSource.images.length}개와 핵심 카피를 읽어 SNS 초안을 생성했습니다.`
      );
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1600);
    } catch (error) {
      setSourceStatus(
        error instanceof Error
          ? error.message
          : "상세페이지 연결 중 오류가 발생했습니다."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/20 bg-brand-400/10 px-3 py-1 text-xs font-semibold text-brand-300">
          <Share2 className="h-3.5 w-3.5" />
          SNS 플래너 편집창
        </div>
        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              상세페이지 이미지를 SNS 카드와 숏폼 대본으로 재가공합니다
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">
              현재 선택 채널 {selectedPlatforms.length}개 · 해시태그 {settings.social.hashtagCount}개 · 기본 이미지 규격 {settings.social.imageFormat}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid min-w-[260px] gap-1">
              <span className="text-xs font-semibold text-gray-500">프로젝트 선택</span>
              <select
                value={projectId}
                onChange={(event) => changeProject(event.target.value)}
                className="rounded-xl border border-white/[0.08] bg-surface-100/70 px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-brand-400/50"
              >
                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} {project.meta ? `· ${project.meta}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={generateFromDetailPage}
              disabled={generating}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-400/30 bg-brand-500/15 px-4 py-2.5 text-sm font-semibold text-brand-100 transition hover:bg-brand-500/25 disabled:cursor-wait disabled:opacity-60"
            >
              {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Layers3 className="h-4 w-4" />}
              상세페이지 이미지로 SNS 자동 생성
            </button>
          </div>
        </div>
        <p className="mt-4 rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3 text-sm text-gray-400">
          현재 SNS 결과 저장 위치: <span className="font-semibold text-white">{selectedProject?.name || projectId}</span>
          {selectedProject?.meta ? <span> · {selectedProject.meta}</span> : null}
        </p>
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-300" />
          <div>
            <h2 className="text-sm font-semibold text-white">상세페이지 연결 상태</h2>
            <p className="mt-1 text-sm leading-6 text-gray-400">{sourceStatus}</p>
          </div>
        </div>
        {qualityGateNotice && (
          <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs leading-5 text-rose-100">
            {qualityGateNotice}
          </pre>
        )}
        {source && (
          <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.2fr]">
            <div className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
              <p className="text-xs font-semibold text-gray-500">연결된 상세페이지</p>
              <h3 className="mt-2 text-lg font-semibold text-white">{source.headline}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">{source.lead}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-400">
                <span className="rounded-full bg-surface-50 px-2 py-1">{source.market}</span>
                <span className="rounded-full bg-surface-50 px-2 py-1">{source.category}</span>
                <span className="rounded-full bg-surface-50 px-2 py-1">Project: {source.projectId}</span>
              </div>
            </div>
            <div className="grid max-h-[260px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {source.images.map((image, index) => (
                <div key={image.id} className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-3">
                  {image.previewSrc ? (
                    <img
                      src={image.previewSrc}
                      alt={image.alt}
                      className="h-28 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-28 items-center justify-center rounded-lg bg-surface-50 text-xs text-gray-500">
                      미리보기 없음
                    </div>
                  )}
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-400">
                    이미지 {index + 1}: {image.overlayText || image.caption || image.alt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        {selectedPlatforms.map((platform) => {
          const config = CHANNELS[platform];
          const draft = drafts[platform] || config.defaults;
          const Icon = config.icon;
          const mode = channelModes[platform] || "view";
          const isEditing = mode === "edit";
          const recipe = getRecipeForPlatform(platform, channelRecipes);
          const isGeneratingThis = generatingPlatform === platform;
          const renderFallbackSource = hydrated
            ? buildFallbackSource(settings, projectId)
            : buildHydrationSafeFallbackSource(settings, projectId);
          const editSource = source || renderFallbackSource;
          const editableDraft = getEditableDraft(draft, platform, editSource, settings, recipe);
          const publishDraft = getPublishDraft(platform, draft, editSource, settings, recipe, projectId);

          return (
            <article key={platform} className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">{platform}</h2>
                    <p className="mt-1 text-xs leading-5 text-gray-500">{config.role}</p>
                  </div>
                </div>
                <span className="rounded-lg bg-surface-100/70 px-2.5 py-1 text-[11px] font-semibold text-gray-300">
                  {config.format}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <button
                  type="button"
                  onClick={() => showChannelPreview(platform)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    !isEditing
                      ? "border-brand-400/40 bg-brand-500/20 text-brand-100"
                      : "border-white/[0.08] bg-surface-100/40 text-gray-300 hover:bg-white/[0.06]"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  보기
                </button>
                <button
                  type="button"
                  onClick={() => startChannelEdit(platform)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isEditing
                      ? "border-brand-400/40 bg-brand-500/20 text-brand-100"
                      : "border-white/[0.08] bg-surface-100/40 text-gray-300 hover:bg-white/[0.06]"
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  편집
                </button>
                <button
                  type="button"
                  onClick={() => saveChannel(platform)}
                  disabled={isGeneratingThis}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-400"
                >
                  {isGeneratingThis ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  저장
                </button>
                {savedPlatform === platform ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    저장됨
                  </span>
                ) : null}
              </div>

              <SmartRecipePanel
                recipe={recipe}
                generating={isGeneratingThis}
                onIntentChange={(intent) => updateChannelRecipe(platform, { intent })}
                onToneChange={(tone) => updateChannelRecipe(platform, { tone })}
                onGenerate={() => generateChannelDraft(platform)}
              />

              {isEditing ? (
                <div className="mt-5 grid gap-3">
                  <EditorField
                    icon={Sparkles}
                    label="후킹 문구"
                    value={editableDraft.hook}
                    onChange={(hook) => updateDraft(platform, { koreanHook: hook })}
                  />
                  <EditorField
                    icon={Copy}
                    label={platform === "TikTok" || platform === "YouTube Shorts" ? "숏폼 대본" : "본문/캡션"}
                    rows={platform === "TikTok" || platform === "YouTube Shorts" ? 6 : 4}
                    value={editableDraft.caption}
                    onChange={(caption) => updateDraft(platform, { koreanCaption: caption })}
                  />
                  <EditorField
                    icon={Hash}
                    label={`해시태그 ${settings.social.hashtagCount}개 기준`}
                    value={draft.hashtags}
                    onChange={(hashtags) => updateDraft(platform, { hashtags })}
                  />
                  <EditorField
                    icon={ImageIcon}
                    label={isShortformVideoPlatform(platform) ? "숏폼 Scene 패키지" : "이미지/영상 프롬프트"}
                    rows={isShortformVideoPlatform(platform) ? 12 : 3}
                    value={editableDraft.visualPrompt}
                    onChange={(visualPrompt) => updateDraft(platform, { koreanVisualPrompt: visualPrompt })}
                  />
                  <EditorField
                    icon={CalendarDays}
                    label="업로드 일정"
                    value={draft.schedule}
                    onChange={(schedule) => updateDraft(platform, { schedule })}
                  />
                </div>
              ) : (
                <SocialChannelPreview
                  platform={platform}
                  format={config.format}
                  draft={publishDraft}
                  settings={settings}
                  projectId={projectId}
                />
              )}
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
        <h2 className="text-lg font-semibold text-white">채널별 산출물 체크</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {["게시글 카피", "이미지/영상 프롬프트", "해시태그/CTA"].map((item) => (
            <div key={item} className="flex items-center gap-2 rounded-xl bg-surface-100/50 p-3 text-sm text-gray-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {saved && (
        <div className="fixed bottom-5 right-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl">
          SNS 자동 생성 결과가 저장되었습니다.
        </div>
      )}
    </div>
  );
}

function SmartRecipePanel({
  recipe,
  generating,
  onIntentChange,
  onToneChange,
  onGenerate,
}: {
  recipe: SocialRecipe;
  generating: boolean;
  onIntentChange: (intent: ContentIntent) => void;
  onToneChange: (tone: ContentTone) => void;
  onGenerate: () => void;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-brand-400/15 bg-brand-500/[0.06] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold text-brand-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI 자동작성 선택
          </p>
          <p className="mt-1 text-xs leading-5 text-gray-500">
            목적과 톤만 고르면 플랫폼에 맞는 카피, 해시태그, 이미지 프롬프트를 다시 작성합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-400 disabled:cursor-wait disabled:opacity-60"
        >
          {generating ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          AI 자동작성
        </button>
      </div>

      <div className="mt-4 grid gap-3">
        <ChoiceGroup
          label="글의 목적"
          options={CONTENT_INTENTS}
          value={recipe.intent}
          onChange={(value) => onIntentChange(value as ContentIntent)}
        />
        <ChoiceGroup
          label="글의 톤"
          options={CONTENT_TONES}
          value={recipe.tone}
          onChange={(value) => onToneChange(value as ContentTone)}
        />
      </div>
    </div>
  );
}

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold text-gray-500">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
              value === option.id
                ? "border-brand-300/50 bg-brand-500/25 text-brand-100"
                : "border-white/[0.08] bg-surface-100/40 text-gray-400 hover:bg-white/[0.06] hover:text-gray-100"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function SocialChannelPreview({
  platform,
  format,
  draft,
  settings,
  projectId,
}: {
  platform: string;
  format: string;
  draft: SocialDraft;
  settings: KexportSettings;
  projectId: string;
}) {
  const scenes = useMemo(
    () => parseShortformScenePackage(draft.shortformScenes || draft.visualPrompt || ""),
    [draft.shortformScenes, draft.visualPrompt]
  );
  const isShortform = isShortformVideoPlatform(platform);

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-white/[0.06] bg-surface-100/40">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-300">
            {platform} preview
          </p>
          <h3 className="mt-1 text-base font-semibold text-white">{draft.hook}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-surface-50 px-2.5 py-1 text-[11px] font-semibold text-gray-400">
          {format}
        </span>
      </div>
      <div className="grid gap-3 p-4">
        <PreviewBlock label={platform === "TikTok" || platform === "YouTube Shorts" ? "대본" : "본문/캡션"}>
          {draft.caption}
        </PreviewBlock>
        <PreviewBlock label="해시태그">{draft.hashtags}</PreviewBlock>
        {draft.shortformStructure ? (
          <PreviewBlock label="숏폼 구성형">
            {`${draft.shortformStructure} · ${draft.shortformSceneCount || 0} scenes`}
          </PreviewBlock>
        ) : null}
        {isShortform && scenes.length > 0 ? (
          <ShortformProductionPanel
            scenes={scenes}
            settings={settings}
            projectId={projectId}
            platform={platform}
          />
        ) : null}
        <PreviewBlock label={isShortformVideoPlatform(platform) ? "Scene 패키지" : "이미지/영상 지시문"}>
          {draft.visualPrompt}
        </PreviewBlock>
        <PreviewBlock label="게시 일정">{draft.schedule}</PreviewBlock>
      </div>
    </div>
  );
}

type SceneAssetState = {
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  finalVideoUrl?: string;
  generationId?: string;
  statusUrl?: string;
  status?: string;
  message?: string;
};

function languageCode(settings: KexportSettings) {
  const text = `${settings.projectDefaults.contentLanguage} ${settings.projectDefaults.countryCode}`.toLowerCase();
  if (/korean|ko|한국/.test(text)) return "ko";
  if (/japanese|ja|jp|日本/.test(text)) return "ja";
  if (/vietnam|vi|vn|tiếng/.test(text)) return "vi";
  if (/thai|th/.test(text)) return "th";
  if (/indonesia|id/.test(text)) return "id";
  if (/malay|ms|my/.test(text)) return "ms";
  if (/chinese|zh|cn/.test(text)) return "zh";
  if (/german|de/.test(text)) return "de";
  if (/arabic|ar|ae/.test(text)) return "ar";
  return "en";
}

function ShortformProductionPanel({
  scenes,
  settings,
  projectId,
  platform,
}: {
  scenes: ParsedShortformScene[];
  settings: KexportSettings;
  projectId: string;
  platform: string;
}) {
  const [selectedScene, setSelectedScene] = useState(scenes[0]?.index || 1);
  const [busy, setBusy] = useState<"" | "image" | "video" | "voice" | "status" | "export">("");
  const [assets, setAssets] = useState<Record<number, SceneAssetState>>({});
  const [libraryAssets, setLibraryAssets] = useState<ShortformAssetRecord[]>([]);
  const scene = scenes.find((item) => item.index === selectedScene) || scenes[0];
  const asset = assets[scene.index] || {};

  const refreshLibrary = async () => {
    const records = await listShortformAssets(projectId).catch(() => []);
    setLibraryAssets(records.filter((record) => record.platform === platform));
  };

  useEffect(() => {
    void refreshLibrary();
  }, [projectId, platform]);

  const updateAsset = (patch: SceneAssetState) => {
    setAssets((current) => ({
      ...current,
      [scene.index]: {
        ...(current[scene.index] || {}),
        ...patch,
      },
    }));
  };

  const sceneLibraryAssets = libraryAssets.filter((item) => item.sceneIndex === scene.index);
  const sceneVideoAsset = sceneLibraryAssets.find((item) => item.kind === "video" && item.url);
  const sceneAudioAsset = sceneLibraryAssets.find((item) => item.kind === "audio" && item.blob);

  const callAssetApi = async (
    action: "image" | "video" | "voice" | "video-status",
    payload: Record<string, unknown>
  ) => {
    const response = await fetch("/api/shortform-assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        geminiModel: settings.ai.media.geminiImageModel,
        higgsfieldBaseUrl: settings.ai.media.higgsfieldBaseUrl,
        higgsfieldDuration: settings.ai.media.higgsfieldDuration,
        higgsfieldResolution: settings.ai.media.higgsfieldResolution,
        elevenLabsVoiceId: settings.ai.media.elevenLabsVoiceId,
        elevenLabsModel: settings.ai.media.elevenLabsModel,
        languageCode: languageCode(settings),
        ...payload,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.message || "Shortform asset generation failed.");
    }
    return result;
  };

  const generateImage = async () => {
    setBusy("image");
    try {
      const result = await callAssetApi("image", { prompt: scene.imagePrompt });
      const imageUrl = `data:${result.mimeType || "image/png"};base64,${result.imageBase64}`;
      await saveShortformAsset({
        projectId,
        platform,
        sceneIndex: scene.index,
        sceneTitle: scene.title,
        kind: "image",
        mimeType: result.mimeType || "image/png",
        name: `Scene ${scene.index} image`,
        blob: dataUrlToBlob(imageUrl),
      });
      await refreshLibrary();
      updateAsset({
        imageUrl,
        message: "Image generated and saved to asset library.",
      });
    } catch (error) {
      updateAsset({ message: error instanceof Error ? error.message : "Image generation failed." });
    } finally {
      setBusy("");
    }
  };

  const generateVideo = async () => {
    setBusy("video");
    try {
      const result = await callAssetApi("video", { prompt: scene.veo3 });
      if (result.videoUrl) {
        await saveShortformAsset({
          projectId,
          platform,
          sceneIndex: scene.index,
          sceneTitle: scene.title,
          kind: "video",
          mimeType: "video/mp4",
          name: `Scene ${scene.index} video`,
          url: result.videoUrl,
        });
        await refreshLibrary();
      }
      updateAsset({
        generationId: result.generationId,
        statusUrl: result.statusUrl,
        status: result.status || "pending",
        videoUrl: result.videoUrl,
        message: result.videoUrl ? "Video generated and saved to asset library." : "Video job submitted.",
      });
    } catch (error) {
      updateAsset({ message: error instanceof Error ? error.message : "Video generation failed." });
    } finally {
      setBusy("");
    }
  };

  const checkVideoStatus = async () => {
    setBusy("status");
    try {
      const result = await callAssetApi("video-status", {
        generationId: asset.generationId,
        statusUrl: asset.statusUrl,
      });
      if (result.videoUrl && result.videoUrl !== asset.videoUrl) {
        await saveShortformAsset({
          projectId,
          platform,
          sceneIndex: scene.index,
          sceneTitle: scene.title,
          kind: "video",
          mimeType: "video/mp4",
          name: `Scene ${scene.index} video`,
          url: result.videoUrl,
        });
        await refreshLibrary();
      }
      updateAsset({
        status: result.status || asset.status,
        videoUrl: result.videoUrl || asset.videoUrl,
        message: result.videoUrl ? "Video is ready and saved to asset library." : `Video status: ${result.status || "pending"}`,
      });
    } catch (error) {
      updateAsset({ message: error instanceof Error ? error.message : "Video status check failed." });
    } finally {
      setBusy("");
    }
  };

  const generateVoice = async () => {
    setBusy("voice");
    try {
      const result = await callAssetApi("voice", { narration: scene.narration });
      const audioUrl = `data:${result.mimeType || "audio/mpeg"};base64,${result.audioBase64}`;
      await saveShortformAsset({
        projectId,
        platform,
        sceneIndex: scene.index,
        sceneTitle: scene.title,
        kind: "audio",
        mimeType: result.mimeType || "audio/mpeg",
        name: `Scene ${scene.index} narration`,
        blob: dataUrlToBlob(audioUrl),
      });
      await refreshLibrary();
      updateAsset({
        audioUrl,
        message: "Narration generated and saved to asset library.",
      });
    } catch (error) {
      updateAsset({ message: error instanceof Error ? error.message : "Narration generation failed." });
    } finally {
      setBusy("");
    }
  };

  const exportFinalMp4 = async () => {
    const videoUrl = asset.videoUrl || sceneVideoAsset?.url || "";
    const audioBlob = sceneAudioAsset?.blob || (asset.audioUrl ? dataUrlToBlob(asset.audioUrl) : null);
    if (!videoUrl || !audioBlob) {
      updateAsset({ message: "A saved video URL and narration audio are required before MP4 export." });
      return;
    }

    setBusy("export");
    try {
      const formData = new FormData();
      formData.append("videoUrl", videoUrl);
      formData.append("sceneTitle", `Scene ${scene.index} ${scene.title}`);
      formData.append("audioFile", audioBlob, `scene-${scene.index}-narration.mp3`);

      const response = await fetch("/api/shortform-export", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "Final MP4 export failed.");
      }

      const mp4Blob = await response.blob();
      const finalVideoUrl = URL.createObjectURL(mp4Blob);
      await saveShortformAsset({
        projectId,
        platform,
        sceneIndex: scene.index,
        sceneTitle: scene.title,
        kind: "final-video",
        mimeType: "video/mp4",
        name: `Scene ${scene.index} final MP4`,
        blob: mp4Blob,
      });
      await refreshLibrary();
      updateAsset({
        finalVideoUrl,
        message: "Final MP4 exported and saved to asset library.",
      });
    } catch (error) {
      updateAsset({ message: error instanceof Error ? error.message : "Final MP4 export failed." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="rounded-xl border border-brand-400/15 bg-brand-500/[0.06] p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="grid gap-1 text-xs font-semibold text-gray-400">
          Scene production
          <select
            value={selectedScene}
            onChange={(event) => setSelectedScene(Number(event.target.value))}
            className="rounded-lg border border-white/[0.08] bg-surface-100/70 px-3 py-2 text-sm text-white outline-none focus:border-brand-400/50"
          >
            {scenes.map((item) => (
              <option key={item.index} value={item.index}>
                Scene {item.index} · {item.title}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <AssetButton busy={busy === "image"} icon={ImageIcon} label="이미지" onClick={generateImage} />
          <AssetButton busy={busy === "video"} icon={Film} label="영상" onClick={generateVideo} />
          <AssetButton busy={busy === "voice"} icon={Volume2} label="나레이션" onClick={generateVoice} />
          <AssetButton busy={busy === "export"} icon={Download} label="MP4" onClick={exportFinalMp4} />
          {asset.generationId || asset.statusUrl ? (
            <AssetButton busy={busy === "status"} icon={RefreshCw} label="상태" onClick={checkVideoStatus} />
          ) : null}
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        {asset.imageUrl ? (
          <img src={asset.imageUrl} alt={`Scene ${scene.index} generated`} className="max-h-72 w-full rounded-lg object-cover" />
        ) : null}
        {asset.videoUrl ? (
          <a
            href={asset.videoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-surface-100/70 px-3 py-2 text-sm font-semibold text-brand-100 hover:bg-white/[0.06]"
          >
            <ExternalLink className="h-4 w-4" />
            Open video
          </a>
        ) : null}
        {asset.audioUrl ? <audio controls src={asset.audioUrl} className="w-full" /> : null}
        {asset.finalVideoUrl ? (
          <video controls src={asset.finalVideoUrl} className="max-h-72 w-full rounded-lg bg-black" />
        ) : null}
      </div>
      {sceneLibraryAssets.length > 0 ? (
        <div className="mt-3 rounded-lg border border-white/[0.06] bg-surface-100/40 p-3">
          <p className="mb-2 text-[11px] font-semibold text-gray-500">Asset library</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {sceneLibraryAssets.slice(0, 8).map((item) => {
              const previewUrl = assetPreviewUrl(item);
              return (
                <a
                  key={item.id}
                  href={previewUrl || undefined}
                  target={previewUrl ? "_blank" : undefined}
                  rel="noreferrer"
                  className="rounded-lg border border-white/[0.06] bg-[#0d0e15]/70 p-2 text-xs text-gray-300 hover:border-brand-400/30"
                >
                  <span className="font-semibold text-white">{item.kind}</span>
                  <span className="mt-1 block truncate text-gray-500">{item.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      ) : null}
      {asset.status || asset.message ? (
        <p className="mt-3 text-xs leading-5 text-gray-400">
          {asset.status ? `Status: ${asset.status}. ` : ""}
          {asset.message || ""}
        </p>
      ) : null}
    </div>
  );
}

function AssetButton({
  busy,
  icon: Icon,
  label,
  onClick,
}: {
  busy: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-400 disabled:cursor-wait disabled:opacity-60"
    >
      {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

function PreviewBlock({ label, children }: { label: string; children: string }) {
  return (
    <div className="rounded-xl border border-white/[0.05] bg-[#0d0e15]/70 p-3">
      <p className="mb-2 text-[11px] font-semibold text-gray-500">{label}</p>
      <p className="whitespace-pre-wrap text-sm leading-6 text-gray-100">{children || "-"}</p>
    </div>
  );
}

function EditorField({
  icon: Icon,
  label,
  value,
  rows = 2,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  rows?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-400">
        <Icon className="h-3.5 w-3.5 text-brand-300" />
        {label}
      </span>
      <textarea
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm leading-6 text-gray-100 outline-none transition focus:border-brand-400/50"
      />
    </label>
  );
}
