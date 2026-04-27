import type { KexportSettings } from "./settings";
import {
  buildExpertOrchestrationPlan,
  type ExpertOrchestrationPlan,
} from "./expert-orchestration";
import type { LayoutDocument } from "./layout-document";

export const LOCALIZED_EXPORT_VERSION = "v15-premium-image2-localized";

export interface StoredFileInput {
  id: string;
  name: string;
  size: string;
  type: "image" | "pdf" | "doc";
  status: "uploading" | "done" | "error";
  progress: number;
  error?: string;
  previewUrl?: string;
}

export interface StoredProductLink {
  id: string;
  url: string;
  host: string;
  role?: "product" | "competitor";
}

export interface LinkExtract {
  url: string;
  host: string;
  title: string;
  description: string;
  images: string[];
  ok: boolean;
  role?: "product" | "competitor";
}

export type ImageTaskMode =
  | "analysis-only"
  | "copy-only"
  | "prompt-only"
  | "generate-banner";

export interface ProjectBrief {
  productName: string;
  productCategory: string;
  keySpecs: string;
  usp: string;
  targetMarket: string;
  targetCustomer: string;
  contentFormat: string;
  desiredLanguage: string;
  requiredTrustElements: string;
  imageTaskMode: ImageTaskMode;
}

export interface ProjectTrustInfo {
  origin: string;
  manufactureCountry: string;
  certifications: string;
  testReports: string;
  patents: string;
  moq: string;
  leadTime: string;
  oemOdm: string;
  packaging: string;
  exportHistory: string;
}

export interface ProjectInputState {
  files: StoredFileInput[];
  links: StoredProductLink[];
  brief: ProjectBrief;
  trust: ProjectTrustInfo;
}

export interface LocalizedContext {
  locale: "ms-MY" | "en-US" | "ja-JP" | "generic";
  market: string;
  language: string;
  category: string;
  subcategory: string;
  tone: string;
  currency: string;
  compliance: string;
  cta: string;
  brandName: string;
  brandColor: string;
}

interface KoreanDraftSection {
  title: string;
  lines: string[];
}

interface LocalizedDraftContent {
  headline: string;
  lead: string;
  benefitMessages: string[];
  advertisingParagraphs: string[];
  imageHeadline: string;
  imageCaption: string;
  imageNotes: string[];
}

interface KoreanDraftBlueprint {
  productName: string;
  eyebrow: string;
  headline: string;
  lead: string;
  benefitMessages: string[];
  audienceMessages: string[];
  trustMessages: string[];
  detailParagraphs: string[];
  overlayCopy: string[];
  cta: string;
}

interface ExportBannerPlan {
  sectionTitle: string;
  mainCopy: string;
  subCopy: string;
  cta: string;
  imageDirection: string;
}

interface ExportImageRecommendation {
  imageNumber: string;
  imageUsage: string;
  recommendedSection: string;
  mainCopy: string;
  subCopy: string;
  cta: string;
  textPlacement: string;
  designTone: string;
  localizedLanguageMode: string;
  prompt: string;
}

type CategoryTrack =
  | "cosmetics"
  | "food"
  | "daily-essentials"
  | "industrial"
  | "general";

interface CategoryTemplateProfile {
  track: CategoryTrack;
  nameKo: string;
  buyerFocusKo: string;
  consumerFocusKo: string;
  bannerToneKo: string;
  proofFocusKo: string;
  pageStructureReasonKo: string;
  pageStructureSectionsKo: string[];
  functionalFallbackKo: string[];
  emotionalFallbackKo: string[];
  differentiatorFallbackKo: string[];
  exportFallbackKo: string[];
  buyerFallbackKo: string[];
  consumerFallbackKo: string[];
  bannerBlueprintsKo: Array<{
    sectionTitle: string;
    mainCopy: string;
    subCopy: string;
    imageDirection: string;
  }>;
}

interface ExportDetailPlan {
  track: CategoryTrack;
  templateName: string;
  productName: string;
  category: string;
  targetMarket: string;
  targetCustomer: string;
  contentFormat: string;
  desiredLanguage: string;
  keySpecLines: string[];
  uspLines: string[];
  productHeadline: string;
  productLead: string;
  competitorAnalysis: string[];
  benchmarkingPoints: string[];
  pageStructureReason: string;
  pageStructureSections: string[];
  functionalValues: string[];
  emotionalValues: string[];
  marketDifferentiators: string[];
  exportCompetitiveness: string[];
  buyerSalesPoints: string[];
  consumerCopy: string[];
  metaDescription: string;
  bannerPlans: ExportBannerPlan[];
  imageDirections: string[];
  uploadedImagePlans: ExportImageRecommendation[];
  imagePrompts: string[];
  trustInfoLines: string[];
  htmlStructure: string[];
  cta: string;
}

interface MarketingPageSection {
  id: string;
  title: string;
  headline: string;
  subheadline?: string;
  bullets?: string[];
  cta?: string;
}

const inputKey = (projectId: string) => `kexport:project:${projectId}:inputs`;
const generatedKey = (projectId: string) =>
  `kexport:project:${projectId}:generated-html`;
const generatedLayoutKey = (projectId: string) =>
  `kexport:project:${projectId}:generated-layout-json`;
const draftKey = (projectId: string) =>
  `kexport:project:${projectId}:korean-draft-html`;
const extractsKey = (projectId: string) =>
  `kexport:project:${projectId}:link-extracts`;
const LARGE_DATA_IMAGE_PATTERN =
  /\s+src=(["'])data:image\/[^"']{120000,}\1/gi;

const MALAY_CATEGORY: Record<string, string> = {
  "CAT-01": "barangan industri dan pengguna",
  "CAT-02": "produk hasil laut",
  "CAT-03": "produk pertanian",
  "CAT-04": "barangan keperluan harian",
  "CAT-05": "produk istimewa Korea",
  "CAT-06": "produk tersuai",
};

const ENGLISH_CATEGORY: Record<string, string> = {
  "CAT-01": "industrial and consumer goods",
  "CAT-02": "seafood products",
  "CAT-03": "agricultural products",
  "CAT-04": "daily essentials",
  "CAT-05": "Korean specialty products",
  "CAT-06": "custom products",
};

const ENGLISH_MARKET_NAME: Record<string, string> = {
  US: "United States",
  VN: "Vietnam",
  TH: "Thailand",
  ID: "Indonesia",
  SG: "Singapore",
  CN: "China",
  DE: "Germany",
  AE: "United Arab Emirates",
};

const JAPANESE_CATEGORY: Record<string, string> = {
  "CAT-01": "\u7523\u696d\u30fb\u6d88\u8cbb\u8ca1",
  "CAT-02": "\u6c34\u7523\u54c1",
  "CAT-03": "\u8fb2\u7523\u54c1",
  "CAT-04": "\u65e5\u7528\u54c1",
  "CAT-05": "\u97d3\u56fd\u7279\u7523\u54c1",
  "CAT-06": "\u30ab\u30b9\u30bf\u30e0\u5546\u54c1",
};

export function createDefaultProjectBrief(
  settings?: KexportSettings
): ProjectBrief {
  return {
    productName: "",
    productCategory:
      settings?.projectDefaults.subcategories?.[0] ||
      settings?.projectDefaults.categoryName ||
      "",
    keySpecs: "",
    usp: "",
    targetMarket:
      settings?.projectDefaults.countryName || settings?.projectDefaults.contentLanguage || "",
    targetCustomer: "",
    contentFormat: "수출용 상세페이지 + 바이어 제안용 카피",
    desiredLanguage:
      settings?.projectDefaults.contentLanguage || settings?.profile.uiLanguage || "",
    requiredTrustElements: "",
    imageTaskMode: "copy-only",
  };
}

export function createEmptyProjectTrustInfo(): ProjectTrustInfo {
  return {
    origin: "",
    manufactureCountry: "",
    certifications: "",
    testReports: "",
    patents: "",
    moq: "",
    leadTime: "",
    oemOdm: "",
    packaging: "",
    exportHistory: "",
  };
}

function normalizeProjectBrief(
  brief: Partial<ProjectBrief> | undefined,
  settings?: KexportSettings
): ProjectBrief {
  return {
    ...createDefaultProjectBrief(settings),
    ...brief,
    imageTaskMode:
      brief?.imageTaskMode === "analysis-only" ||
      brief?.imageTaskMode === "copy-only" ||
      brief?.imageTaskMode === "prompt-only" ||
      brief?.imageTaskMode === "generate-banner"
        ? brief.imageTaskMode
        : "copy-only",
  };
}

function normalizeProjectTrustInfo(
  trust: Partial<ProjectTrustInfo> | undefined
): ProjectTrustInfo {
  return {
    ...createEmptyProjectTrustInfo(),
    ...trust,
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isQuotaExceededError(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014)
  );
}

function compactHtmlForStorage(html: string) {
  return html.replace(
    LARGE_DATA_IMAGE_PATTERN,
    ' src="" data-kexport-image-omitted="true" data-kexport-omitted-reason="local-storage-quota"'
  );
}

function compactInputForStorage(input: ProjectInputState): ProjectInputState {
  return {
    files: input.files.map((file) => {
      if (!file.previewUrl?.startsWith("data:image/")) return file;
      if (file.previewUrl.length < 120_000) return file;

      return {
        ...file,
        previewUrl: undefined,
      };
    }),
    links: input.links,
    brief: input.brief,
    trust: input.trust,
  };
}

function pruneOversizedKexportStorage(activeKey: string) {
  const keysToRemove: string[] = [];

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith("kexport:") || key === activeKey) continue;

    const value = window.localStorage.getItem(key) || "";
    if (
      key.startsWith("kexport:draft:") ||
      (value.length > 500_000 && /data:image\//.test(value))
    ) {
      keysToRemove.push(key);
    }
  }

  keysToRemove.forEach((key) => window.localStorage.removeItem(key));
}

function safeSetStorage(key: string, value: string, fallbackValue?: string) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (!isQuotaExceededError(error)) {
      console.warn("KExport local save failed", error);
      return false;
    }
  }

  try {
    pruneOversizedKexportStorage(key);
    window.localStorage.removeItem(key);
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {}

    if (fallbackValue && fallbackValue !== value) {
      window.localStorage.setItem(key, fallbackValue);
    }
  } catch (fallbackError) {
    console.warn("KExport compact local save failed", fallbackError);
  }

  return false;
}

function detectToneKind(tone: string | undefined) {
  const value = (tone || "").toLowerCase();
  if (/impact|concise|ê°„|gan|\uac04\uacb0|\uc784\ud329/.test(value)) {
    return "impact";
  }
  if (/friendly|conversation|ì¹œ|chin|\uce5c\uadfc|\uad6c\uc5b4/.test(value)) {
    return "friendly";
  }
  if (/emotional|aspirational|ê°|gam|\uac10\uc131/.test(value)) {
    return "emotional";
  }
  return "professional";
}

function toneForMarket(
  tone: string | undefined,
  locale: LocalizedContext["locale"]
) {
  const kind = detectToneKind(tone);

  if (locale === "ms-MY") {
    if (kind === "emotional") return "emosi, hangat dan aspirasi";
    if (kind === "impact") return "ringkas, jelas dan berimpak";
    if (kind === "friendly") return "mesra dan mudah didekati";
    return "profesional dan boleh dipercayai";
  }

  if (locale === "ja-JP") {
    if (kind === "emotional") {
      return "\u611f\u6027\u306b\u8a34\u3048\u308b\u4e0a\u8cea\u306a\u30c8\u30fc\u30f3";
    }
    if (kind === "impact") {
      return "\u7c21\u6f54\u3067\u5370\u8c61\u306b\u6b8b\u308b\u30c8\u30fc\u30f3";
    }
    if (kind === "friendly") {
      return "\u89aa\u3057\u307f\u3084\u3059\u304f\u81ea\u7136\u306a\u30c8\u30fc\u30f3";
    }
    return "\u4fe1\u983c\u611f\u306e\u3042\u308b\u4e0a\u54c1\u306a\u30c8\u30fc\u30f3";
  }

  if (kind === "emotional") return "emotional and aspirational";
  if (kind === "impact") return "concise and high-impact";
  if (kind === "friendly") return "friendly and conversational";
  return "professional and trustworthy";
}

function cleanTitle(title: string) {
  return title
    .replace(/\s+/g, " ")
    .replace(/\bExample Domain\b/i, "")
    .trim();
}

function hasKorean(value: string | undefined) {
  return Boolean(value && /[\u3131-\u318e\uac00-\ud7a3]/.test(value));
}

function hasJapanese(value: string | undefined) {
  return Boolean(value && /[\u3040-\u30ff\u3400-\u9fff]/.test(value));
}

function hasLongLatinText(value: string | undefined) {
  return Boolean(value && /[A-Za-z]{3,}/.test(value));
}

function hasSettingLeak(value: string | undefined) {
  return Boolean(
    value &&
      /Localized Market Strategy|Content language|Category:|Promotional tone|Currency:|INCELLSHOP for|tailored for|This page introduces|Contact us for export partnership|Editable Product Visuals/i.test(
        value
      )
  );
}

function isSafeSourceText(
  value: string | undefined,
  context: LocalizedContext
) {
  const text = value?.trim();
  if (!text || hasSettingLeak(text) || hasKorean(text)) return false;
  if (context.locale === "ja-JP") return hasJapanese(text) && !hasLongLatinText(text);
  if (context.locale === "ms-MY") return !hasJapanese(text);
  return !hasJapanese(text);
}

function isLikelyUsableImageUrl(src: string | undefined) {
  const value = src?.trim();
  if (!value) return false;

  const lower = value.toLowerCase();
  if (lower.startsWith("data:image/svg")) return false;
  if (lower.startsWith("data:image/")) return true;

  return !(
    /\.(svg|ico)(\?|#|$)/.test(lower) ||
    /favicon|logo|icon|sprite|placeholder|blank|loading|spinner|avatar|profile|pixel|1x1|noimage|default-image|dummy/.test(
      lower
    ) ||
    /(?:^|[\/_-])(?:16|24|32|48|64|80)x(?:16|24|32|48|64|80)(?:[\/_.-]|$)/.test(
      lower
    )
  );
}

export function getProjectImageUrls(
  input: ProjectInputState,
  extracts: LinkExtract[],
  limit = 6
) {
  const uploadedImages = input.files
    .filter((file) => file.type === "image" && file.previewUrl)
    .map((file) => file.previewUrl as string);
  const extractedImages = applyExtractRoles(extracts, input)
    .filter((item) => (item.role || "product") === "product")
    .flatMap((item) => item.images)
    .filter(isLikelyUsableImageUrl);

  return Array.from(new Set([...uploadedImages, ...extractedImages])).slice(
    0,
    limit
  );
}

function getLinksByRole(
  input: ProjectInputState,
  role: "product" | "competitor"
) {
  const matched = input.links.filter((link) => (link.role || "product") === role);
  if (matched.length > 0) return matched;
  return role === "product" ? input.links : [];
}

function applyExtractRoles(
  extracts: LinkExtract[],
  input: ProjectInputState
): LinkExtract[] {
  return extracts.map((extract, index) => {
    const linkedRole =
      input.links.find((link) => link.url === extract.url)?.role ||
      input.links[index]?.role ||
      extract.role ||
      "product";
    return {
      ...extract,
      role: linkedRole,
    };
  });
}

export function getExtractsByRole(
  extracts: LinkExtract[],
  input: ProjectInputState,
  role: "product" | "competitor"
) {
  const hydrated = applyExtractRoles(extracts, input);
  const matched = hydrated.filter((extract) => (extract.role || "product") === role);
  if (matched.length > 0) return matched;
  return role === "product" ? hydrated : [];
}

export function getCompetitorImageUrls(
  input: ProjectInputState,
  extracts: LinkExtract[],
  limit = 8
) {
  return Array.from(
    new Set(
      getExtractsByRole(extracts, input, "competitor")
        .flatMap((item) => item.images)
        .filter(isLikelyUsableImageUrl)
    )
  ).slice(0, limit);
}

function ctaForMarket(
  value: string | undefined,
  locale: LocalizedContext["locale"]
) {
  const cta = value?.trim();

  if (locale === "ja-JP") {
    return cta && hasJapanese(cta)
      ? cta
      : "\u8a73\u3057\u304f\u76f8\u8ac7\u3059\u308b";
  }

  if (locale === "ms-MY") {
    return cta && !hasKorean(cta) && !hasJapanese(cta)
      ? cta
      : "Hubungi kami untuk kerjasama eksport dan pengedaran di Malaysia.";
  }

  return cta && !hasKorean(cta) ? cta : "Contact us for export partnership.";
}

function inferSubcategory(settings: KexportSettings | undefined, language: "ms" | "en" | "ja") {
  const categoryId = settings?.projectDefaults.categoryId || "";
  const source = [
    settings?.projectDefaults.categoryName,
    ...(settings?.projectDefaults.subcategories || []),
  ]
    .join(" ")
    .toLowerCase();

  const isCosmetics =
    categoryId === "CAT-01" ||
    /cosmetic|beauty|skin|skincare|\u5316\u7ca7|\u30b3\u30b9\u30e1|\ud654\uc7a5/.test(
      source
    );
  const isFood =
    /food|drink|\u98df|\u98f2|\uc2dd\ud488|\uc74c\ub8cc/.test(source);
  const isFashion =
    /fashion|textile|\u30d5\u30a1\u30c3\u30b7\u30e7\u30f3|\uc758\ub958|\uc12c\uc720/.test(
      source
    );

  if (language === "ja") {
    if (isCosmetics) return "\u97d3\u56fd\u30b3\u30b9\u30e1";
    if (isFood) return "\u97d3\u56fd\u98df\u54c1";
    if (isFashion) return "\u97d3\u56fd\u30d5\u30a1\u30c3\u30b7\u30e7\u30f3";
    return JAPANESE_CATEGORY[categoryId] || "\u97d3\u56fd\u8f38\u51fa\u5546\u54c1";
  }

  if (language === "ms") {
    if (isCosmetics) return "kosmetik Korea";
    if (isFood) return "makanan dan minuman Korea";
    if (isFashion) return "fesyen dan tekstil Korea";
    return MALAY_CATEGORY[categoryId] || "produk premium Korea";
  }

  if (isCosmetics) return "Korean cosmetics";
  if (isFood) return "Korean food and beverage";
  if (isFashion) return "Korean fashion and textiles";
  return ENGLISH_CATEGORY[categoryId] || "Korean export product";
}

export function getLocalizedContext(settings?: KexportSettings): LocalizedContext {
  const countryCode = settings?.projectDefaults.countryCode || "US";

  if (countryCode === "MY") {
    return {
      locale: "ms-MY",
      market: "Malaysia",
      language: "Bahasa Melayu",
      category:
        MALAY_CATEGORY[settings?.projectDefaults.categoryId || ""] ||
        "produk Korea",
      subcategory: inferSubcategory(settings, "ms"),
      tone: toneForMarket(settings?.brandGuide.tone, "ms-MY"),
      currency: settings?.projectDefaults.currency || "MYR",
      compliance:
        "Semak dakwaan produk, label bahan, status halal jika berkaitan, dan garis panduan pengiklanan Malaysia sebelum diterbitkan.",
      cta: ctaForMarket(settings?.brandGuide.defaultCta, "ms-MY"),
      brandName: settings?.brandGuide.brandName || "KExport",
      brandColor: settings?.brandGuide.primaryColor || "#6d5dfc",
    };
  }

  if (countryCode === "JP") {
    return {
      locale: "ja-JP",
      market: "\u65e5\u672c",
      language: "\u65e5\u672c\u8a9e",
      category:
        JAPANESE_CATEGORY[settings?.projectDefaults.categoryId || ""] ||
        "\u97d3\u56fd\u8f38\u51fa\u5546\u54c1",
      subcategory: inferSubcategory(settings, "ja"),
      tone: toneForMarket(settings?.brandGuide.tone, "ja-JP"),
      currency: settings?.projectDefaults.currency || "JPY",
      compliance:
        "\u516c\u958b\u524d\u306b\u5546\u54c1\u8868\u793a\u3001\u5e83\u544a\u8868\u73fe\u3001\u6210\u5206\u8868\u793a\u3001\u85ac\u6a5f\u6cd5\u306a\u3069\u306e\u65e5\u672c\u5411\u3051\u78ba\u8a8d\u3092\u884c\u3063\u3066\u304f\u3060\u3055\u3044\u3002",
      cta: ctaForMarket(settings?.brandGuide.defaultCta, "ja-JP"),
      brandName: settings?.brandGuide.brandName || "KExport",
      brandColor: settings?.brandGuide.primaryColor || "#6d5dfc",
    };
  }

  return {
    locale: countryCode === "US" ? "en-US" : "generic",
    market:
      ENGLISH_MARKET_NAME[countryCode] ||
      (hasKorean(settings?.projectDefaults.countryName)
        ? "target market"
        : settings?.projectDefaults.countryName) ||
      "United States",
    language: settings?.projectDefaults.contentLanguage || "English",
    category:
      ENGLISH_CATEGORY[settings?.projectDefaults.categoryId || ""] ||
      "Korean export product",
    subcategory: inferSubcategory(settings, "en"),
    tone: toneForMarket(settings?.brandGuide.tone, "en-US"),
    currency: settings?.projectDefaults.currency || "USD",
    compliance:
      "Review product claims, labeling, and market-specific advertising rules before publishing.",
    cta: ctaForMarket(settings?.brandGuide.defaultCta, "en-US"),
    brandName: settings?.brandGuide.brandName || "KExport",
    brandColor: settings?.brandGuide.primaryColor || "#6d5dfc",
  };
}

export function buildHeadlineVariants(
  settings: KexportSettings | undefined,
  sourceTitle?: string
) {
  const context = getLocalizedContext(settings);
  const title = isSafeSourceText(sourceTitle, context)
    ? cleanTitle(sourceTitle || "")
    : "";

  if (context.locale === "ja-JP") {
    const product = title || context.subcategory;
    return [
      `${product}\u3067\u3001\u6bce\u65e5\u306e\u808c\u5370\u8c61\u3092\u7f8e\u3057\u304f\u3002`,
      `\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u306b\u5c4a\u3051\u308b\u3001\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u30b1\u30a2\u3002`,
      `${context.brandName}\u304c\u63d0\u6848\u3059\u308b\u3001\u4fe1\u983c\u611f\u306e\u3042\u308b${context.subcategory}\u3002`,
    ];
  }

  if (context.locale === "ms-MY") {
    const product = title || `${context.subcategory} premium`;
    return [
      `${product} yang memahami gaya hidup Malaysia`,
      `Serlahkan keyakinan harian dengan ${context.subcategory}`,
      `${context.brandName}: pilihan ${context.subcategory} untuk pasaran Malaysia`,
    ];
  }

  const product = title || `Premium ${context.subcategory}`;
  return [
    `${product} tailored for ${context.market}`,
    `Bring Korean quality to ${context.market} customers`,
    `${context.brandName}: export-ready ${context.subcategory} for modern buyers`,
  ];
}

function normalizeStoredLink(link: Partial<StoredProductLink> | undefined) {
  if (!link?.url || !link.host) return null;
  const normalized: StoredProductLink = {
    id: link.id || crypto.randomUUID(),
    url: link.url,
    host: link.host,
    role: link.role === "competitor" ? "competitor" : "product",
  };
  return normalized;
}

export function getProjectInput(
  projectId: string,
  settings?: KexportSettings
): ProjectInputState {
  const emptyState = {
    files: [],
    links: [],
    brief: createDefaultProjectBrief(settings),
    trust: createEmptyProjectTrustInfo(),
  } satisfies ProjectInputState;

  if (typeof window === "undefined") return emptyState;

  try {
    const raw = window.localStorage.getItem(inputKey(projectId));
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as Partial<ProjectInputState>;
    return {
      files: Array.isArray(parsed.files) ? parsed.files : [],
      links: Array.isArray(parsed.links)
        ? parsed.links
            .map((link) => normalizeStoredLink(link))
            .filter((link): link is StoredProductLink => link !== null)
        : [],
      brief: normalizeProjectBrief(parsed.brief, settings),
      trust: normalizeProjectTrustInfo(parsed.trust),
    };
  } catch {
    return emptyState;
  }
}

export function saveProjectInput(projectId: string, input: ProjectInputState) {
  if (typeof window === "undefined") return;
  safeSetStorage(
    inputKey(projectId),
    JSON.stringify(input),
    JSON.stringify(compactInputForStorage(input))
  );
}

export function getGeneratedHtml(projectId: string) {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(generatedKey(projectId)) || "";
}

export function getGeneratedLayout(projectId: string): LayoutDocument | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(generatedLayoutKey(projectId));
    if (!raw) return null;
    return JSON.parse(raw) as LayoutDocument;
  } catch {
    return null;
  }
}

export function saveGeneratedHtml(projectId: string, html: string) {
  if (typeof window === "undefined") return;
  safeSetStorage(generatedKey(projectId), html, compactHtmlForStorage(html));
  window.dispatchEvent(
    new CustomEvent("kexport:generated-updated", {
      detail: { projectId, html },
    })
  );
}

export function saveGeneratedLayout(projectId: string, layout: LayoutDocument) {
  if (typeof window === "undefined") return;

  const raw = JSON.stringify(layout);
  safeSetStorage(generatedLayoutKey(projectId), raw, raw);
  window.dispatchEvent(
    new CustomEvent("kexport:generated-layout-updated", {
      detail: { projectId, layout },
    })
  );
}

export function getKoreanDraftHtml(projectId: string) {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(draftKey(projectId)) || "";
}

export function saveKoreanDraftHtml(projectId: string, html: string) {
  if (typeof window === "undefined") return;
  safeSetStorage(draftKey(projectId), html, compactHtmlForStorage(html));
  window.dispatchEvent(
    new CustomEvent("kexport:draft-updated", {
      detail: { projectId, html },
    })
  );
}

export function getProjectExtracts(projectId: string): LinkExtract[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(extractsKey(projectId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LinkExtract[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectExtracts(projectId: string, extracts: LinkExtract[]) {
  if (typeof window === "undefined") return;
  const compactExtracts = extracts.map((extract) => ({
    ...extract,
    images: extract.images.filter(isLikelyUsableImageUrl).slice(0, 8),
  }));
  safeSetStorage(
    extractsKey(projectId),
    JSON.stringify(compactExtracts),
    JSON.stringify(compactExtracts.map((extract) => ({ ...extract, images: [] })))
  );
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripHtml(value: string) {
  return decodeHtmlEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(value: string) {
  return value
    .split(/[\n.!?。！？]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractKoreanDraftSections(html: string): KoreanDraftSection[] {
  const sections = [...html.matchAll(/<section[^>]*>([\s\S]*?)<\/section>/gi)];
  const sourceBlocks = sections.length
    ? sections.map((match) => match[1])
    : [html];

  return sourceBlocks
    .map((block) => {
      const title =
        stripHtml(block.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i)?.[1] || "") ||
        "\ucd08\uc548";
      const withoutHeading = block.replace(/<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/gi, " ");
      const listLines = [...withoutHeading.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
        .map((match) => stripHtml(match[1]))
        .filter(Boolean);
      const paragraphLines = [...withoutHeading.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
        .flatMap((match) => splitSentences(stripHtml(match[1])))
        .filter(Boolean);
      const fallbackLines =
        listLines.length || paragraphLines.length
          ? []
          : splitSentences(stripHtml(withoutHeading));

      return {
        title,
        lines: [...listLines, ...paragraphLines, ...fallbackLines].filter(
          isMeaningfulDraftLine
        ),
      };
    })
    .filter((section) => section.lines.length > 0);
}

function isMeaningfulDraftLine(line: string) {
  if (!line || line.length < 5) return false;
  if (!hasKorean(line)) return false;
  return !/적어주세요|추가하세요|수정하는 작업용|최종 공개본|대상 시장|최종 언어|카테고리|작업 번호|이미지 편집기|가림 레이어|참고 파일|아직 이미지|현지화 요청|이 화면은/.test(
    line
  );
}

function sectionLines(sections: KoreanDraftSection[], pattern: RegExp) {
  return sections
    .filter((section) => pattern.test(section.title))
    .flatMap((section) => section.lines);
}

function uniqueLines(lines: string[]) {
  return Array.from(new Set(lines.map((line) => line.trim()).filter(Boolean)));
}

function localizeDraftLine(line: string, context: LocalizedContext) {
  const source = line.toLowerCase();
  const hasMoisture = /보습|수분|촉촉|건조|윤기/.test(source);
  const hasCleanse = /클렌징|세안|파우더|워시|洗|cleansing/.test(source);
  const hasSensitive = /진정|민감|저자극|순한|자극/.test(source);
  const hasPremium = /프리미엄|고급|상질|품질|믿을|신뢰/.test(source);
  const hasIngredient = /성분|원료|인증|검증|테스트/.test(source);
  const hasEasyUse = /매일|간편|휴대|사용|아침|저녁/.test(source);

  if (context.locale === "ja-JP") {
    if (hasCleanse) {
      return "\u6bce\u65e5\u306e\u6d17\u9854\u306b\u3001\u3059\u3063\u304d\u308a\u3068\u3057\u305f\u6e05\u6f54\u611f\u3068\u4e0a\u8cea\u306a\u4f7f\u7528\u611f\u3092\u63d0\u6848\u3002";
    }
    if (hasMoisture) {
      return "\u4e7e\u71e5\u304c\u6c17\u306b\u306a\u308b\u808c\u306b\u3001\u3046\u308b\u304a\u3044\u611f\u306e\u3042\u308b\u5370\u8c61\u3092\u5c4a\u3051\u308b\u30b1\u30a2\u3002";
    }
    if (hasSensitive) {
      return "\u654f\u611f\u306b\u50be\u304d\u304c\u3061\u306a\u808c\u306b\u3082\u914d\u616e\u3057\u305f\u3001\u3084\u3055\u3057\u3044\u5370\u8c61\u306e\u30b1\u30a2\u3002";
    }
    if (hasIngredient) {
      return "\u6210\u5206\u3084\u54c1\u8cea\u60c5\u5831\u3092\u5206\u304b\u308a\u3084\u3059\u304f\u4f1d\u3048\u3001\u8cfc\u5165\u524d\u306e\u5b89\u5fc3\u611f\u3092\u9ad8\u3081\u307e\u3059\u3002";
    }
    if (hasEasyUse) {
      return "\u6bce\u65e5\u306e\u30eb\u30fc\u30c6\u30a3\u30f3\u306b\u53d6\u308a\u5165\u308c\u3084\u3059\u3044\u3001\u7d9a\u3051\u3084\u3059\u3044\u4f7f\u3044\u5fc3\u5730\u3092\u8a34\u6c42\u3002";
    }
    if (hasPremium) {
      return "\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u611f\u3068\u4fe1\u983c\u611f\u3092\u3001\u6e05\u6f54\u611f\u306e\u3042\u308b\u30d3\u30b8\u30e5\u30a2\u30eb\u3067\u8868\u73fe\u3002";
    }
    return "\u97d3\u56fd\u767a\u306e\u54c1\u8cea\u3068\u4f7f\u3044\u3084\u3059\u3055\u3092\u3001\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u306b\u4f1d\u308f\u308b\u8a00\u8449\u3067\u7d39\u4ecb\u3002";
  }

  if (context.locale === "ms-MY") {
    if (hasCleanse) {
      return "Pembersihan harian yang terasa segar, bersih dan mudah dimasukkan dalam rutin penjagaan diri.";
    }
    if (hasMoisture) {
      return "Sesuai untuk pengguna yang mahukan rasa lembap, selesa dan yakin sepanjang hari.";
    }
    if (hasSensitive) {
      return "Mesej produk ditulis dengan lembut supaya sesuai untuk pembeli yang mengutamakan keselesaan kulit.";
    }
    if (hasIngredient) {
      return "Maklumat bahan, kualiti dan bukti produk dipersembahkan dengan jelas untuk membina kepercayaan.";
    }
    if (hasPremium) {
      return "Menonjolkan kualiti premium Korea dengan visual yang bersih dan mesej yang mudah dipercayai.";
    }
    return "Manfaat produk disusun semula dalam Bahasa Melayu yang jelas, mesra dan sesuai untuk pembeli tempatan.";
  }

  if (hasCleanse) {
    return "A clean daily-care experience that feels fresh, polished, and easy to understand.";
  }
  if (hasMoisture) {
    return "A moisture-focused message for buyers who want comfort and a healthy-looking impression.";
  }
  if (hasSensitive) {
    return "Gentle positioning for buyers who care about comfort and a low-stress daily routine.";
  }
  if (hasIngredient) {
    return "Clear ingredient and quality information helps build buyer confidence before purchase.";
  }
  if (hasPremium) {
    return "Premium Korean quality is presented with a clean, trustworthy brand impression.";
  }
  return "The Korean draft is rewritten into buyer-friendly local marketing language.";
}

function buildLocalizedDraftContent(
  draftHtml: string | undefined,
  context: LocalizedContext
): LocalizedDraftContent {
  const sections = extractKoreanDraftSections(draftHtml || "");
  const benefitSource = uniqueLines([
    ...sectionLines(sections, /효능|소구|장점|혜택|특징|베네핏|추천|신뢰/i),
    ...sections.flatMap((section) => section.lines),
  ]).slice(0, 6);
  const copySource = uniqueLines([
    ...sectionLines(sections, /광고|문구|카피|스토리|본문|제안|cta|오버레이/i),
    ...benefitSource,
  ]).slice(0, 4);
  const imageSource = uniqueLines(
    sectionLines(sections, /이미지|비주얼|사진|오버레이/i)
  ).slice(0, 3);
  const benefitMessages = uniqueLines(
    benefitSource.map((line) => localizeDraftLine(line, context))
  ).slice(0, 4);
  const copyMessages = uniqueLines(
    copySource.map((line) => localizeDraftLine(line, context))
  ).slice(0, 3);

  if (context.locale === "ja-JP") {
    const hasCleanse = /클렌징|세안|파우더|워시|cleansing/i.test(
      benefitSource.join(" ")
    );
    const headline = hasCleanse
      ? "\u6bce\u65e5\u306e\u6d17\u9854\u306b\u3001\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u3059\u3063\u304d\u308a\u611f\u3092\u3002"
      : `${context.subcategory}\u3067\u3001\u6bce\u65e5\u306e\u808c\u5370\u8c61\u3092\u7f8e\u3057\u304f\u3002`;

    return {
      headline,
      lead:
        benefitMessages[0] ||
        `${context.subcategory}\u306e\u9b45\u529b\u3092\u3001\u3072\u3068\u76ee\u3067\u4f1d\u308f\u308b\u8a00\u8449\u3068\u6d17\u7df4\u3055\u308c\u305f\u8868\u73fe\u3067\u5c4a\u3051\u307e\u3059\u3002`,
      benefitMessages,
      advertisingParagraphs:
        copyMessages.length > 0
          ? copyMessages
          : [
              "\u6bce\u65e5\u306e\u30b1\u30a2\u3092\u3001\u3088\u308a\u5fc3\u5730\u3088\u304f\u6574\u3048\u308b\u97d3\u56fd\u767a\u306e\u30c7\u30a4\u30ea\u30fc\u30b1\u30a2\u3068\u3057\u3066\u63d0\u6848\u3057\u307e\u3059\u3002",
              "\u77ed\u3044\u30b3\u30d4\u30fc\u3067\u3082\u4e0a\u8cea\u611f\u3001\u6e05\u6f54\u611f\u3001\u4fe1\u983c\u611f\u304c\u4f1d\u308f\u308b\u69cb\u6210\u3067\u3001\u5546\u54c1\u306e\u9b45\u529b\u3092\u307e\u3063\u3059\u3050\u8a34\u6c42\u3057\u307e\u3059\u3002",
            ],
      imageHeadline: hasCleanse
        ? "\u6bce\u65e5\u306e\u6d17\u9854\u306b\u4e0a\u8cea\u611f\u3092\u3002"
        : "\u6bce\u65e5\u306e\u30b1\u30a2\u306b\u3001\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u611f\u3092\u3002",
      imageCaption:
        imageSource.length > 0
          ? localizeDraftLine(imageSource[0], context)
          : "\u6e05\u6f54\u611f\u306e\u3042\u308b\u808c\u5370\u8c61\u3092\u652f\u3048\u308b\u88fd\u54c1\u30d3\u30b8\u30e5\u30a2\u30eb",
      imageNotes: imageSource.map((line) => localizeDraftLine(line, context)),
    };
  }

  if (context.locale === "ms-MY") {
    return {
      headline: `${context.subcategory} yang memahami rutin harian pengguna Malaysia`,
      lead:
        benefitMessages[0] ||
        `${context.subcategory} ini ditulis sebagai pilihan premium yang mudah difahami dan dekat dengan rutin harian pengguna ${context.market}.`,
      benefitMessages,
      advertisingParagraphs:
        copyMessages.length > 0
          ? copyMessages
          : [
              "Produk Korea ini dipersembahkan dengan mesej yang bersih, meyakinkan dan sesuai untuk kegunaan harian.",
              "Susunan ayat menonjolkan manfaat utama, imej premium, dan sebab pembeli tempatan boleh mempercayainya.",
            ],
      imageHeadline: "Penjagaan harian berkualiti dari Korea",
      imageCaption: imageSource[0]
        ? localizeDraftLine(imageSource[0], context)
        : "Visual produk dengan kapsyen tempatan yang mudah difahami.",
      imageNotes: imageSource.map((line) => localizeDraftLine(line, context)),
    };
  }

  return {
    headline: `${context.subcategory} tailored for ${context.market}`,
    lead:
      benefitMessages[0] ||
      `Positioned as a premium Korean ${context.subcategory} with clear daily-use appeal for buyers in ${context.market}.`,
    benefitMessages,
    advertisingParagraphs:
      copyMessages.length > 0
        ? copyMessages
        : [
            "The product story is framed around everyday appeal, a polished brand impression, and a clear reason to choose it.",
            "Benefits, trust cues, and visual hooks are arranged so the page can convert quickly at first glance.",
          ],
    imageHeadline: "Premium Korean quality for everyday use",
    imageCaption: imageSource[0]
      ? localizeDraftLine(imageSource[0], context)
      : "Product visual prepared with localized overlay copy.",
    imageNotes: imageSource.map((line) => localizeDraftLine(line, context)),
  };
}

function extractDescription(
  primary: LinkExtract | undefined,
  context: LocalizedContext
) {
  const description = primary?.description?.trim();
  if (
    description &&
    isSafeSourceText(description, context) &&
    !/No description was found/i.test(description)
  ) {
    return escapeHtml(description);
  }

  if (context.locale === "ja-JP") {
    return `${context.subcategory}\u306e\u9b45\u529b\u3092\u3001\u3072\u3068\u76ee\u3067\u4f1d\u308f\u308b\u8a00\u8449\u3068\u6d17\u7df4\u3055\u308c\u305f\u5370\u8c61\u3067\u5c4a\u3051\u307e\u3059\u3002`;
  }

  if (context.locale === "ms-MY") {
    return `${context.subcategory} ini dipersembahkan sebagai pilihan premium Korea yang mudah diyakini dan dekat dengan rutin harian pengguna Malaysia.`;
  }

  return `A premium Korean ${context.subcategory} presented with a clean, confident message for buyers in ${context.market}.`;
}

export function buildGeneratedHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  settings?: KexportSettings,
  draftHtml?: string
) {
  const context = getLocalizedContext(settings);
  const normalizedExtracts = applyExtractRoles(extracts, input);
  const exportPlan = buildExportDetailPlan(input, normalizedExtracts, settings, context);
  const orchestrationPlan = settings
    ? buildExpertOrchestrationPlan(settings, input, normalizedExtracts, context)
    : undefined;
  const imageUrls = getProjectImageUrls(input, extracts, 6);
  return buildLocalizedExportHtml(
    projectId,
    input,
    normalizedExtracts,
    imageUrls,
    context,
    exportPlan,
    orchestrationPlan,
    draftHtml
  );
}

export function buildKoreanDraftHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  settings?: KexportSettings
) {
  const context = getLocalizedContext(settings);
  const imageUrls = getProjectImageUrls(input, extracts, 4);
  const plan = buildExportDetailPlan(input, extracts, settings, context);
  const sections = buildKoreanMarketingSections(plan, input);

  return renderMarketingArticle(
    projectId,
    "v6-image-copy-draft",
    "ko-KR",
    plan.metaDescription,
    `${context.brandName} · ${plan.targetMarket} · ${plan.category}`,
    context.brandColor,
    "지금 만나보기",
    sections,
    "제품 비주얼",
    koreanDraftImageMarkup(imageUrls, sections, context.brandColor),
    "kexport-draft",
    true
  );

  return `
<article class="kexport-draft" data-kexport-draft-locale="ko-KR" data-kexport-draft-version="v4-category-engine" data-kexport-project-id="${escapeHtml(projectId)}" data-kexport-meta-description="${escapeHtml(plan.metaDescription)}">
  <section>
    <p>${escapeHtml(`${context.brandName} · ${plan.targetMarket} · ${plan.category}`)}</p>
    <h1>${escapeHtml(plan.productHeadline)}</h1>
    <p>${escapeHtml(plan.productLead)}</p>
  </section>

  <section>
    <h2>경쟁사/시장 분석</h2>
    <ul>${listItems(plan.competitorAnalysis)}</ul>
  </section>

  <section>
    <h2>벤치마킹 포인트</h2>
    <ul>${listItems(plan.benchmarkingPoints)}</ul>
  </section>

  <section>
    <h2>추천 페이지 구조</h2>
    <p>${escapeHtml(plan.pageStructureReason)}</p>
    <ul>${listItems(plan.pageStructureSections)}</ul>
  </section>

  <section>
    <h2>제품 핵심 가치 정리</h2>
    <h3>기능적 가치</h3>
    <ul>${listItems(plan.functionalValues)}</ul>
    <h3>감성적 가치</h3>
    <ul>${listItems(plan.emotionalValues)}</ul>
    <h3>시장 차별성</h3>
    <ul>${listItems(plan.marketDifferentiators)}</ul>
    <h3>수출 경쟁력</h3>
    <ul>${listItems(plan.exportCompetitiveness)}</ul>
  </section>

  <section>
    <h2>바이어용 세일즈 포인트</h2>
    <ul>${listItems(plan.buyerSalesPoints)}</ul>
  </section>

  <section>
    <h2>소비자용 상세페이지 카피</h2>
    ${plan.consumerCopy.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
  </section>

  <section>
    <h2>메타 디스크립션</h2>
    <p>${escapeHtml(plan.metaDescription)}</p>
  </section>

  <section>
    <h2>섹션별 배너 문구</h2>
    ${plan.bannerPlans
      .map(
        (banner) => `
      <h3>${escapeHtml(banner.sectionTitle)}</h3>
      <ul>${listItems([
        `메인 카피: ${banner.mainCopy}`,
        `서브 카피: ${banner.subCopy}`,
        `CTA 문구: ${banner.cta}`,
      ])}</ul>`
      )
      .join("")}
  </section>

  <section>
    <h2>이미지 지시문</h2>
    <ul>${listItems(plan.imageDirections)}</ul>
    ${koreanDraftImageMarkup(imageUrls)}
  </section>

  <section>
    <h2>업로드 이미지별 적용 카피 제안</h2>
    ${plan.uploadedImagePlans
      .map(
        (item) => `
      <h3>${escapeHtml(item.imageNumber)} · ${escapeHtml(item.imageUsage)}</h3>
      <ul>${listItems([
        `추천 섹션: ${item.recommendedSection}`,
        `메인 카피: ${item.mainCopy}`,
        `서브 카피: ${item.subCopy}`,
        `CTA 문구: ${item.cta}`,
        `텍스트 배치 위치: ${item.textPlacement}`,
        `디자인 톤: ${item.designTone}`,
        `현지 언어 적용 방식: ${item.localizedLanguageMode}`,
      ])}</ul>`
      )
      .join("")}
  </section>

  <section>
    <h2>이미지 생성/편집용 프롬프트</h2>
    <ul>${listItems(plan.imagePrompts)}</ul>
  </section>

  <section>
    <h2>신뢰 정보 문구</h2>
    <ul>${listItems(plan.trustInfoLines)}</ul>
  </section>

  <section>
    <h2>필요 시 HTML 구조</h2>
    <ul>${listItems(plan.htmlStructure)}</ul>
  </section>

  <section>
    <h2>마무리 CTA</h2>
    <p>${escapeHtml(plan.cta)}</p>
  </section>
</article>`;
}

function getDraftHeading(html: string | undefined) {
  return stripHtml(html?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || "");
}

function getDraftLead(html: string | undefined) {
  const firstSection = html?.match(/<section[^>]*>([\s\S]*?)<\/section>/i)?.[1] || "";
  const paragraphs = [...firstSection.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => stripHtml(match[1]))
    .filter(Boolean);
  return paragraphs[paragraphs.length - 1] || "";
}

function isSafeLocalizedText(value: string | undefined, context: LocalizedContext) {
  const text = value?.trim();
  if (!text || hasSettingLeak(text)) return false;

  if (context.locale === "ja-JP") {
    return hasJapanese(text) && !hasKorean(text);
  }

  return !hasKorean(text);
}

function maybeLocalizedDetail(
  value: string | undefined,
  context: LocalizedContext,
  fallback: string
) {
  return isSafeLocalizedText(value, context) ? (value as string).trim() : fallback;
}

function localizedProductLabel(plan: ExportDetailPlan, context: LocalizedContext) {
  if (isSafeLocalizedText(plan.productName, context)) {
    return plan.productName.trim();
  }

  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics") return `${context.brandName}\u306e\u97d3\u56fd\u30b3\u30b9\u30e1`;
    if (plan.track === "food") return `${context.brandName}\u306e\u97d3\u56fd\u98df\u54c1`;
    if (plan.track === "daily-essentials") return `${context.brandName}\u306e\u65e5\u7528\u54c1`;
    if (plan.track === "industrial") return `${context.brandName}\u306e\u7523\u696d\u6750`;
    return `${context.brandName}\u306e\u97d3\u56fd\u8f38\u51fa\u5546\u54c1`;
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics") return `${context.brandName} penjagaan kulit Korea`;
    if (plan.track === "food") return `${context.brandName} produk makanan Korea`;
    if (plan.track === "daily-essentials") return `${context.brandName} produk harian Korea`;
    if (plan.track === "industrial") return `${context.brandName} penyelesaian industri Korea`;
    return `${context.brandName} produk eksport Korea`;
  }

  if (plan.track === "cosmetics") return `${context.brandName} Korean skincare`;
  if (plan.track === "food") return `${context.brandName} Korean food`;
  if (plan.track === "daily-essentials") return `${context.brandName} Korean daily essentials`;
  if (plan.track === "industrial") return `${context.brandName} Korean industrial solution`;
  return `${context.brandName} Korean export product`;
}

function localizeHeading(
  plan: ExportDetailPlan,
  context: LocalizedContext,
  draftHtml?: string
) {
  const draftHeading = getDraftHeading(draftHtml);
  if (isSafeLocalizedText(draftHeading, context)) return draftHeading;
  const productLabel = localizedProductLabel(plan, context);

  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics") {
      return "\u6bce\u65e5\u306e\u30b1\u30a2\u306b\u3001\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u5370\u8c61\u3092\u3002";
    }
    return `${productLabel}\u306e\u9b45\u529b\u3092\u3001${context.market}\u306e\u304a\u5ba2\u69d8\u306b\u4f1d\u308f\u308b\u4e00\u8a00\u306b\u3002`;
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics") {
      return "Rutin harian yang nampak lebih segar dan meyakinkan.";
    }
    return `${productLabel} dengan mesej yang jelas untuk pasaran ${context.market}`;
  }

  if (plan.track === "cosmetics") {
    return "A cleaner daily ritual for fresher-looking skin.";
  }

  return `${productLabel} shaped for buyers in ${context.market}`;

  if (context.locale === "ja-JP") {
    return `${plan.productName}の価値を、${plan.targetMarket}市場で伝わる一言に。`;
  }

  if (context.locale === "ms-MY") {
    return `${plan.productName} untuk mesej yang lebih jelas di pasaran ${plan.targetMarket}`;
  }

  return `${plan.productName} for a clearer ${plan.targetMarket} market message`;
}

function localizeLead(
  plan: ExportDetailPlan,
  context: LocalizedContext,
  draftHtml?: string
) {
  const draftLead = getDraftLead(draftHtml);
  if (isSafeLocalizedText(draftLead, context)) return draftLead;

  if (context.locale === "ja-JP") {
    return "消費者向け訴求とバイヤー向け信頼情報を、一つの流れで読める構成に整理しました。";
  }

  if (context.locale === "ms-MY") {
    return "Mesej pengguna dan maklumat kepercayaan untuk pembeli disusun dalam satu aliran yang jelas dan mudah dibaca.";
  }

  return "Consumer-facing appeal and buyer-ready trust information are arranged in one clear flow.";
}

function localizedMetaDescription(plan: ExportDetailPlan, context: LocalizedContext) {
  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics") {
      return `${plan.productName}の魅力を日本向けに整理した化粧品ページ。使用感、信頼情報、問い合わせ導線を短く明確に設計。`;
    }
    if (plan.track === "food") {
      return `${plan.productName}を日本向けに再構成した食品ページ。味の魅力、原産地情報、取引確認ポイントを簡潔に整理。`;
    }
    if (plan.track === "daily-essentials") {
      return `${plan.productName}の使いやすさを日本向けに整理した生活用品ページ。利便性、信頼情報、問い合わせ導線を明快に設計。`;
    }
    if (plan.track === "industrial") {
      return `${plan.productName}の仕様と適用価値を日本向けに整理した産業材ページ。技術信頼と取引情報を簡潔に提示。`;
    }
    return `${plan.productName}を日本向けに再構成した輸出向け商品ページ。価値訴求、信頼情報、問い合わせ導線を短く明確に整理。`;
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics") {
      return `${plan.productName} untuk pasaran ${plan.targetMarket}, dengan mesej kecantikan yang bersih, maklumat kepercayaan, dan CTA eksport yang jelas.`;
    }
    if (plan.track === "food") {
      return `${plan.productName} untuk pasaran ${plan.targetMarket}, dengan daya tarikan rasa, maklumat asal produk, dan CTA pengedaran yang jelas.`;
    }
    if (plan.track === "daily-essentials") {
      return `${plan.productName} untuk pasaran ${plan.targetMarket}, dengan fokus pada kemudahan harian, maklumat kepercayaan, dan CTA pembelian borong.`;
    }
    if (plan.track === "industrial") {
      return `${plan.productName} untuk pasaran ${plan.targetMarket}, dengan fokus pada spesifikasi, keyakinan teknikal, dan maklumat perdagangan yang jelas.`;
    }
    return `${plan.productName} untuk pasaran ${plan.targetMarket}, dengan manfaat utama, maklumat kepercayaan, dan CTA eksport yang jelas.`;
  }

  if (plan.track === "cosmetics") {
    return `${plan.productName} for ${plan.targetMarket}, with beauty-focused benefits, trust-ready proof, and a stronger inquiry path.`;
  }
  if (plan.track === "food") {
    return `${plan.productName} for ${plan.targetMarket}, with taste appeal, origin-ready proof, and a clearer distribution inquiry path.`;
  }
  if (plan.track === "daily-essentials") {
    return `${plan.productName} for ${plan.targetMarket}, with everyday-use appeal, retail-ready trust information, and a clearer inquiry path.`;
  }
  if (plan.track === "industrial") {
    return `${plan.productName} for ${plan.targetMarket}, with spec-driven value, technical proof, and a stronger buyer inquiry path.`;
  }
  return `${plan.productName} for ${plan.targetMarket}, with clear benefits, export-ready trust information, and a stronger inquiry path.`;
}

function localizedAnalysisLines(
  plan: ExportDetailPlan,
  extracts: LinkExtract[],
  context: LocalizedContext
) {
  const competitorHosts = extracts
    .filter((item) => (item.role || "product") === "competitor")
    .map((item) => item.host)
    .filter(Boolean);

  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics") {
      return competitorHosts.length > 0
        ? [
            `${competitorHosts.join("・")}などの競合ページは、第一画面で印象を強く見せる一方、成分・認証・取引情報は後ろに置かれがちです。`,
            "本構成では、使用感訴求と信頼情報を分けて配置し、日本の消費者とバイヤーの読み筋を両立させます。",
          ]
        : [
            `${plan.targetMarket}向けの化粧品ページでは、清潔感のある印象と成分・認証の信頼が同時に見える構成が有効です。`,
            "競合URLが不足しているため、化粧品カテゴリの購買導線と輸出用信頼情報を中心に設計しています。",
          ];
    }
    if (plan.track === "food") {
      return competitorHosts.length > 0
        ? [
            `${competitorHosts.join("・")}などの競合ページは、味や見た目の印象を先に見せますが、原産地や流通条件は埋もれやすい傾向があります。`,
            "本構成では、食の魅力と輸出判断情報を分けて配置し、日本のバイヤーが確認しやすい流れを作ります。",
          ]
        : [
            `${plan.targetMarket}向け食品ページでは、味の印象と原産地・流通信頼を同時に見せる構成が有効です。`,
            "競合URLが不足しているため、食の魅力と輸出判断情報の両立を中心に設計しています。",
          ];
    }
    if (plan.track === "daily-essentials") {
      return competitorHosts.length > 0
        ? [
            `${competitorHosts.join("・")}などの競合ページは、機能説明に偏りやすく、毎日使う理由や継続購入の納得感が弱い傾向があります。`,
            "本構成では、使いやすさと信頼情報を分けて配置し、生活用品としての納得感を高めます。",
          ]
        : [
            `${plan.targetMarket}向け生活用品ページでは、使いやすさと信頼情報がすぐ読める構成が有効です。`,
            "競合URLが不足しているため、生活導線と流通判断情報を中心に設計しています。",
          ];
    }
    if (plan.track === "industrial") {
      return competitorHosts.length > 0
        ? [
            `${competitorHosts.join("・")}などの競合ページは、仕様を並べる一方で、適用先や取引判断情報が断片的になりがちです。`,
            "本構成では、仕様・適用先・検証情報・取引条件を分けて配置し、技術検討と購買判断の流れを整えます。",
          ]
        : [
            `${plan.targetMarket}向け産業材ページでは、仕様と適用価値、検証情報、取引条件が短く整理された構成が有効です。`,
            "競合URLが不足しているため、技術検討と輸出判断情報の両立を中心に設計しています。",
          ];
    }
    return competitorHosts.length > 0
      ? [
          `${competitorHosts.join("・")}などの競合ページは、第一画面で商品印象を強く見せる一方、取引判断情報は後ろに置かれる傾向があります。`,
          "本構成では、日本の消費者向けメッセージとバイヤー向け確認情報を分けて配置し、読みやすさを高めます。",
        ]
      : [
          `${plan.targetMarket}市場では、商品価値を短く伝えたあとに信頼情報をすぐ確認できる構成が有効です。`,
          "競合URLが不足しているため、市場適合性と輸出用信頼情報を中心にベンチマークしました。",
        ];
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics") {
      return competitorHosts.length > 0
        ? [
            `Halaman pesaing seperti ${competitorHosts.join(", ")} sering menekankan visual kecantikan dahulu, tetapi maklumat bahan, pensijilan, dan urusan pembeli kurang menonjol.`,
            "Struktur ini memisahkan mesej penggunaan dan mesej kepercayaan supaya pembeli dan pengguna membaca dengan lebih yakin.",
          ]
        : [
            `Untuk halaman kosmetik di ${plan.targetMarket}, visual yang bersih dan bukti kepercayaan perlu muncul bersama sejak awal.`,
            "Memandangkan URL pesaing belum mencukupi, struktur ini dibina berdasarkan aliran beli kategori kosmetik dan keperluan eksport.",
          ];
    }
    if (plan.track === "food") {
      return competitorHosts.length > 0
        ? [
            `Halaman pesaing seperti ${competitorHosts.join(", ")} biasanya menonjolkan rasa dan visual dahulu, tetapi maklumat asal produk dan urusan pengedaran kurang jelas.`,
            "Struktur ini memisahkan tarikan makanan dan maklumat eksport supaya lebih mudah dinilai oleh pembeli.",
          ]
        : [
            `Untuk halaman makanan di ${plan.targetMarket}, tarikan rasa dan maklumat asal produk perlu dibaca dalam aliran yang sama.`,
            "Memandangkan URL pesaing belum mencukupi, struktur ini memberi tumpuan kepada mesej rasa dan bukti kepercayaan eksport.",
          ];
    }
    if (plan.track === "daily-essentials") {
      return competitorHosts.length > 0
        ? [
            `Halaman pesaing seperti ${competitorHosts.join(", ")} sering menerangkan fungsi, tetapi kurang meyakinkan tentang sebab produk ini sesuai untuk kegunaan harian dan pembelian berulang.`,
            "Struktur ini mengangkat kemudahan penggunaan dan maklumat kepercayaan secara berasingan supaya mesej lebih mudah difahami.",
          ]
        : [
            `Untuk halaman barangan harian di ${plan.targetMarket}, kemudahan penggunaan dan maklumat kepercayaan perlu muncul lebih awal.`,
            "Memandangkan URL pesaing belum mencukupi, struktur ini memberi tumpuan kepada aliran penggunaan dan keyakinan pembeli.",
          ];
    }
    if (plan.track === "industrial") {
      return competitorHosts.length > 0
        ? [
            `Halaman pesaing seperti ${competitorHosts.join(", ")} cenderung menyusun spesifikasi, tetapi tidak selalu menjelaskan aplikasi sebenar dan syarat perdagangan dengan jelas.`,
            "Struktur ini memisahkan spesifikasi, aplikasi, bukti teknikal, dan maklumat perdagangan supaya lebih mudah dinilai oleh pembeli B2B.",
          ]
        : [
            `Untuk halaman industri di ${plan.targetMarket}, spesifikasi, aplikasi, dan maklumat perdagangan perlu diringkaskan dengan lebih terus.`,
            "Memandangkan URL pesaing belum mencukupi, struktur ini memfokuskan pada kejelasan teknikal dan kesiapsiagaan perdagangan.",
          ];
    }
    return competitorHosts.length > 0
      ? [
          `Halaman pesaing seperti ${competitorHosts.join(", ")} biasanya menonjolkan visual dan manfaat awal, tetapi maklumat transaksi pembeli sering kurang jelas.`,
          "Struktur ini memisahkan mesej pengguna dan mesej pembeli supaya kedua-duanya cepat difahami.",
        ]
      : [
          `Untuk pasaran ${plan.targetMarket}, struktur yang menunjukkan nilai produk dahulu dan bukti kepercayaan selepas itu lebih meyakinkan.`,
          "Memandangkan URL pesaing belum mencukupi, strategi ini dibina daripada maklumat produk dan keperluan pasaran sasaran.",
        ];
  }

  if (plan.track === "cosmetics") {
    return [
      `For ${plan.targetMarket}, cosmetics pages work best when beauty appeal and trust signals appear together from the first screen.`,
      competitorHosts.length > 0
        ? `Competitor pages such as ${competitorHosts.join(", ")} often lead with visual appeal but push ingredients, certifications, and buyer details too far down.`
        : "Because competitor URLs are limited, the structure leans on cosmetics-specific buyer and consumer reading behavior rather than imitation.",
    ];
  }
  if (plan.track === "food") {
    return [
      `For ${plan.targetMarket}, food pages need taste appeal, origin trust, and buyer-readiness to appear in one clear flow.`,
      competitorHosts.length > 0
        ? `Competitor pages such as ${competitorHosts.join(", ")} often show appetite appeal first while leaving origin and distribution details less visible.`
        : "Because competitor URLs are limited, the structure leans on food-category export priorities rather than imitation.",
    ];
  }
  if (plan.track === "daily-essentials") {
    return [
      `For ${plan.targetMarket}, daily-essentials pages need convenience and repeat-use reasons to show up quickly alongside retail trust cues.`,
      competitorHosts.length > 0
        ? `Competitor pages such as ${competitorHosts.join(", ")} often explain functions but underplay repeat-use logic and buyer-facing proof.`
        : "Because competitor URLs are limited, the structure leans on daily-use and retail-readiness priorities rather than imitation.",
    ];
  }
  if (plan.track === "industrial") {
    return [
      `For ${plan.targetMarket}, industrial pages need specs, application fit, technical proof, and trade readiness to appear in a tighter order.`,
      competitorHosts.length > 0
        ? `Competitor pages such as ${competitorHosts.join(", ")} often list specifications but leave application logic and trade-readiness too fragmented.`
        : "Because competitor URLs are limited, the structure leans on industrial buyer and technical-review priorities rather than imitation.",
    ];
  }
  return [
    `For ${plan.targetMarket}, the page should lead with one clear promise and then move quickly into trust and supply-readiness details.`,
    competitorHosts.length > 0
      ? `Competitor pages such as ${competitorHosts.join(", ")} often lead with visual appeal but leave buyer-readiness details too late.`
      : "Because competitor URLs are limited, the structure focuses on market fit and export-readiness rather than mimicry.",
  ];
}

function localizedBenchmarkLines(plan: ExportDetailPlan, context: LocalizedContext) {
  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics") {
      return [
        "ファーストビューでは、効果表現より先に清潔感と使用イメージを見せます。",
        "成分・認証・パッケージ対応はバイヤー確認用に別セクション化します。",
        "生活導線の中に置いたときの自然さを短い見出しで伝えます。",
      ];
    }
    if (plan.track === "food") {
      return [
        "第一画面では味や印象を短く見せ、その後に原産地と流通情報を続けます。",
        "家庭用・ギフト用・業務用など、用途別の読み筋を分けて見せます。",
        "原産地、認証、MOQ、納期は一つの信頼セクションにまとめます。",
      ];
    }
    if (plan.track === "daily-essentials") {
      return [
        "第一画面では便利さを一言で見せ、その後に継続使用の理由を続けます。",
        "生活用品は衛生感と使いやすさを短い言葉で繰り返し補強します。",
        "包装単位、納期、OEM/ODMはバイヤー用カードにまとめます。",
      ];
    }
    if (plan.track === "industrial") {
      return [
        "第一画面では適用先と核心性能を一言で見せます。",
        "仕様、適用産業、試験・認証、取引条件は別々のブロックで整理します。",
        "技術検討と購買検討の流れが切れないよう、証拠情報を前倒しで配置します。",
      ];
    }
    return [
      "ファーストビューでは、商品説明より先に価値の一言を見せます。",
      "バイヤー向け情報と消費者向け訴求は混ぜず、別セクションに分けて可読性を高めます。",
      "原産地、認証、MOQ、納期、OEM/ODM、包装情報は信頼情報セクションにまとめます。",
    ];
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics") {
      return [
        "Bahagian pertama perlu menunjukkan impresi kecantikan yang bersih sebelum penjelasan panjang.",
        "Maklumat bahan, pensijilan, dan pembungkusan perlu dipisahkan sebagai blok kepercayaan pembeli.",
        "Bahasa perlu pendek, lembut, dan mudah dipadankan dengan visual rutin harian.",
      ];
    }
    if (plan.track === "food") {
      return [
        "Bahagian pertama perlu menunjukkan identiti rasa sebelum maklumat yang lebih teknikal.",
        "Asal produk, pensijilan, dan urusan pengedaran perlu dikumpulkan dalam satu blok kepercayaan.",
        "Penggunaan rumah, hadiah, atau foodservice boleh dipisahkan sebagai aliran manfaat.",
      ];
    }
    if (plan.track === "daily-essentials") {
      return [
        "Bahagian pertama perlu menunjukkan kemudahan penggunaan dalam satu ayat yang jelas.",
        "Sebab produk ini sesuai untuk kegunaan berulang perlu diperkukuh dalam seksyen tengah.",
        "MOQ, masa penghantaran, dan pembungkusan perlu jelas untuk pembeli runcit dan pengedar.",
      ];
    }
    if (plan.track === "industrial") {
      return [
        "Bahagian pertama perlu menunjukkan aplikasi dan prestasi utama secara terus.",
        "Spesifikasi, bukti teknikal, dan maklumat perdagangan perlu dipisahkan supaya mudah dinilai.",
        "Copy perlu ringkas, tepat, dan lebih dekat dengan keperluan pembeli B2B.",
      ];
    }
 
    return [
      "Bahagian pertama perlu menunjukkan satu nilai utama yang mudah difahami.",
      "Mesej untuk pembeli dan pengguna akhir dipisahkan supaya aliran bacaan lebih jelas.",
      "Asal produk, pensijilan, MOQ, masa penghantaran, OEM/ODM, dan pembungkusan perlu disatukan dalam satu blok kepercayaan.",
    ];
  }

  if (plan.track === "cosmetics") {
    return [
      "Lead with a beauty impression and one clean promise before the heavier details.",
      "Keep ingredients, certifications, and packaging-readiness in a separate buyer proof block.",
      "Use shorter, softer copy that works well with routine-driven visuals.",
    ];
  }
  if (plan.track === "food") {
    return [
      "Lead with taste or product identity before the heavier trade details.",
      "Group origin, certifications, and distribution-readiness in one trust section.",
      "Separate home-use, gifting, and foodservice relevance so buyers can scan faster.",
    ];
  }
  if (plan.track === "daily-essentials") {
    return [
      "Lead with the everyday convenience in one clear sentence.",
      "Reinforce why the item fits repeat use instead of only describing features.",
      "Keep MOQ, lead time, and packaging-readiness explicit for retail buyers.",
    ];
  }
  if (plan.track === "industrial") {
    return [
      "Lead with application fit and core performance before broader positioning language.",
      "Separate specs, technical proof, and trade terms into distinct scan-friendly blocks.",
      "Keep the copy tighter and more evidence-led for B2B review flows.",
    ];
  }
  return [
    "Lead with one sharp market-facing promise in the first screen.",
    "Separate buyer-facing proof from consumer-facing copy instead of mixing both audiences in one paragraph.",
    "Keep origin, certifications, MOQ, lead time, OEM/ODM, and packaging in a dedicated trust block.",
  ];
}

function localizedCoreValueMarkup(
  input: ProjectInputState,
  plan: ExportDetailPlan,
  context: LocalizedContext
) {
  const specs = splitInputLines(input.brief.keySpecs);
  const usps = splitInputLines(input.brief.usp);

  const functional =
    specs.length > 0
      ? specs.map((line, index) =>
          maybeLocalizedDetail(
            line,
            context,
            context.locale === "ja-JP"
              ? `機能ポイント ${index + 1} を、短く明確な説明で見せます。`
              : context.locale === "ms-MY"
                ? `Poin fungsi ${index + 1} disusun dalam ayat ringkas dan jelas.`
                : `Functional point ${index + 1} is presented in a short, clear line.`
          )
        )
      : context.locale === "ja-JP"
        ? ["主要スペックと使用価値を、モバイルで読みやすい短文カードとして整理します。"]
        : context.locale === "ms-MY"
          ? ["Spesifikasi utama dan nilai penggunaan disusun dalam kad ayat pendek yang mudah dibaca di mudah alih."]
          : ["Key specs and usage value are arranged as short mobile-friendly cards."];

  const emotional =
    context.locale === "ja-JP"
      ? plan.track === "cosmetics"
        ? ["清潔感、上質感、やさしさがひと目で伝わるトーンに整えます。"]
        : plan.track === "food"
          ? ["食卓に自然に置ける安心感と上質感が伝わるトーンに整えます。"]
          : plan.track === "daily-essentials"
            ? ["使いやすさ、清潔感、生活になじむ安心感が伝わるトーンに整えます。"]
            : plan.track === "industrial"
              ? ["技術信頼と安定感が短い表現でも伝わるトーンに整えます。"]
              : ["清潔感、上質感、信頼感がひと目で伝わるトーンに整えます。"]
      : context.locale === "ms-MY"
        ? plan.track === "cosmetics"
          ? ["Nada keseluruhan dibina supaya terasa bersih, premium, dan lembut untuk kategori kecantikan."]
          : plan.track === "food"
            ? ["Nada keseluruhan dibina supaya terasa menyelerakan, meyakinkan, dan sesuai untuk produk makanan."]
            : plan.track === "daily-essentials"
              ? ["Nada keseluruhan dibina supaya terasa praktikal, bersih, dan mudah dipercayai untuk penggunaan harian."]
              : plan.track === "industrial"
                ? ["Nada keseluruhan dibina supaya terasa teknikal, stabil, dan sesuai untuk pembeli B2B."]
                : ["Nada keseluruhan dibina supaya terasa bersih, premium, dan boleh dipercayai pada pandangan pertama."]
        : plan.track === "cosmetics"
          ? ["The tone is shaped to feel clean, premium, and gentle for a beauty category audience."]
          : plan.track === "food"
            ? ["The tone is shaped to feel appetizing, trustworthy, and export-ready for a food category audience."]
            : plan.track === "daily-essentials"
              ? ["The tone is shaped to feel practical, clean, and dependable for daily-use products."]
              : plan.track === "industrial"
                ? ["The tone is shaped to feel technical, stable, and credible for B2B review flows."]
                : ["The overall tone is shaped to feel clean, premium, and trustworthy at first glance."];

  const differentiators =
    usps.length > 0
      ? usps.map((line, index) =>
          maybeLocalizedDetail(
            line,
            context,
            context.locale === "ja-JP"
              ? `差別化ポイント ${index + 1} を見出し級のメッセージに変換します。`
              : context.locale === "ms-MY"
                ? `USP ${index + 1} ditukar menjadi mesej utama yang mudah diingat.`
                : `USP ${index + 1} is converted into a memorable headline-level message.`
          )
        )
      : context.locale === "ja-JP"
        ? ["競合が機能説明だけで終わる部分を、価値訴求と信頼情報の組み合わせで差別化します。"]
        : context.locale === "ms-MY"
          ? ["Halaman ini membezakan diri melalui gabungan manfaat produk dan maklumat kepercayaan yang jelas."]
          : ["The page differentiates by pairing value messaging with clear trust information."];

  const exportReady =
    context.locale === "ja-JP"
      ? [
          "MOQ、納期、OEM/ODM、包装、輸出実績を取引判断前に見つけやすく整理します。",
        ]
      : context.locale === "ms-MY"
        ? [
            "MOQ, masa penghantaran, OEM/ODM, pembungkusan, dan rekod eksport disusun supaya mudah diperiksa sebelum perbincangan jualan.",
          ]
        : [
            "MOQ, lead time, OEM/ODM, packaging, and export history are arranged so buyers can verify them before outreach.",
          ];

  const labels =
    context.locale === "ja-JP"
      ? ["機能的価値", "感性的価値", "市場差別化", "輸出競争力"]
      : context.locale === "ms-MY"
        ? ["Nilai fungsional", "Nilai emosi", "Pembezaan pasaran", "Daya saing eksport"]
        : ["Functional value", "Emotional value", "Market differentiation", "Export competitiveness"];

  const groups = [functional, emotional, differentiators, exportReady];

  return groups
    .map(
      (group, index) => `
    <div class="market-card">
      <h3>${escapeHtml(labels[index])}</h3>
      <ul>${listItems(group)}</ul>
    </div>`
    )
    .join("");
}

function localizedBuyerPoints(
  input: ProjectInputState,
  plan: ExportDetailPlan,
  context: LocalizedContext
) {
  const trust = input.trust;

  if (context.locale === "ja-JP") {
    return [
      plan.track === "industrial"
        ? `${plan.targetMarket}向け産業材ページでは、仕様確認の流れの中で取引判断情報を見失わない構成が重要です。`
        : plan.track === "food"
          ? `${plan.targetMarket}向け食品ページでは、味の訴求と流通判断情報を同時に確認できる構成が重要です。`
          : plan.track === "cosmetics"
            ? `${plan.targetMarket}向け化粧品ページでは、使用感訴求の後に成分・認証・取引情報がすぐ確認できる構成が重要です。`
            : `${plan.targetMarket}向けには、消費者訴求の前後で取引判断情報を見失わない構成が重要です。`,
      trust.moq ? `MOQ: ${trust.moq}` : "MOQは商談前に確認しやすい位置へ整理します。",
      trust.leadTime ? `納期: ${trust.leadTime}` : "納期情報はバイヤー向けセクションで明示します。",
      trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "OEM/ODM対応範囲は別カードで提示します。",
    ];
  }

  if (context.locale === "ms-MY") {
    return [
      plan.track === "industrial"
        ? `Untuk pembeli industri di ${plan.targetMarket}, struktur yang memisahkan spesifikasi dan syarat perdagangan lebih mudah diyakini.`
        : plan.track === "food"
          ? `Untuk pembeli makanan di ${plan.targetMarket}, struktur yang memisahkan tarikan produk dan maklumat pengedaran lebih mudah dinilai.`
          : plan.track === "cosmetics"
            ? `Untuk pembeli kosmetik di ${plan.targetMarket}, struktur yang memisahkan imej produk dan maklumat bahan/kepercayaan lebih mudah diyakini.`
            : `Untuk pembeli di ${plan.targetMarket}, struktur yang memisahkan nilai produk dan syarat perdagangan lebih mudah diyakini.`,
      trust.moq ? `MOQ: ${trust.moq}` : "MOQ perlu ditunjukkan dengan jelas sebelum CTA pembeli.",
      trust.leadTime ? `Masa penghantaran: ${trust.leadTime}` : "Maklumat masa penghantaran perlu dijadikan sebahagian daripada blok pembeli.",
      trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "Skop OEM/ODM disusun sebagai maklumat cadangan jualan.",
    ];
  }

  return [
    plan.track === "industrial"
      ? `For ${plan.targetMarket} industrial buyers, the page should separate technical review from trade-readiness information.`
      : plan.track === "food"
        ? `For ${plan.targetMarket} food buyers, the page should separate appetite appeal from distribution-readiness information.`
        : plan.track === "cosmetics"
          ? `For ${plan.targetMarket} beauty buyers, the page should separate beauty appeal from ingredient and trade-readiness information.`
          : `For ${plan.targetMarket} buyers, the page should separate market appeal from trade-readiness information.`,
    trust.moq ? `MOQ: ${trust.moq}` : "MOQ should sit in a dedicated buyer block before the inquiry CTA.",
    trust.leadTime ? `Lead time: ${trust.leadTime}` : "Lead time should be visible in the buyer-facing proof section.",
    trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "OEM/ODM scope should be presented as a sales-readiness point.",
  ];
}

function localizedConsumerCopy(
  input: ProjectInputState,
  plan: ExportDetailPlan,
  context: LocalizedContext
) {
  const usp = splitInputLines(input.brief.usp);
  const specs = splitInputLines(input.brief.keySpecs);
  const corePoint = maybeLocalizedDetail(
    usp[0] || specs[0],
    context,
    context.locale === "ja-JP"
      ? "商品の価値を一言で伝えるメインメッセージを中心に構成します。"
      : context.locale === "ms-MY"
        ? "Halaman ini disusun di sekitar satu mesej utama yang mudah difahami."
        : "The page is built around one clear message that lands at first glance."
  );

  if (context.locale === "ja-JP") {
    return [
      plan.track === "cosmetics"
        ? `${plan.productName}は、第一画面の印象とその後の安心情報の流れが特に重要です。`
        : plan.track === "food"
          ? `${plan.productName}は、味の印象とその後の原産地・安心情報の流れが重要です。`
          : plan.track === "daily-essentials"
            ? `${plan.productName}は、使いやすさの一言とその後の信頼情報の流れが重要です。`
            : plan.track === "industrial"
              ? `${plan.productName}は、適用価値の一言とその後の仕様・検証情報の流れが重要です。`
              : `${plan.productName}は、第一画面で伝わる一言と、その後に続く安心情報の流れが重要です。`,
      corePoint,
      "各セクションは短い見出しと1〜2文の説明で区切り、モバイルでも読み疲れしない構成にします。",
    ];
  }

  if (context.locale === "ms-MY") {
    return [
      plan.track === "cosmetics"
        ? `${plan.productName} perlu dibaca melalui satu janji kecantikan utama di bahagian atas dan disokong oleh bukti kepercayaan di bahagian bawah.`
        : plan.track === "food"
          ? `${plan.productName} perlu dibaca melalui satu janji rasa atau identiti produk di bahagian atas dan disokong oleh maklumat asal serta pengedaran di bawah.`
          : plan.track === "daily-essentials"
            ? `${plan.productName} perlu dibaca melalui satu janji kemudahan utama di bahagian atas dan disokong oleh bukti penggunaan harian di bawah.`
            : plan.track === "industrial"
              ? `${plan.productName} perlu dibaca melalui satu janji aplikasi atau prestasi di bahagian atas dan disokong oleh bukti teknikal di bawah.`
              : `${plan.productName} perlu dibaca melalui satu janji utama di bahagian atas dan disokong oleh bukti yang jelas di bahagian bawah.`,
      corePoint,
      "Setiap seksyen dibina dengan tajuk pendek dan penerangan ringkas supaya selesa dibaca di skrin mudah alih.",
    ];
  }

  return [
    plan.track === "cosmetics"
      ? `${plan.productName} should open with one clear beauty promise and then move into proof without losing softness or trust.`
      : plan.track === "food"
        ? `${plan.productName} should open with one clear taste or identity promise and then move into origin and buyer proof without losing momentum.`
        : plan.track === "daily-essentials"
          ? `${plan.productName} should open with one clear convenience promise and then move into repeat-use proof without losing momentum.`
          : plan.track === "industrial"
            ? `${plan.productName} should open with one clear application or performance promise and then move into technical proof without losing momentum.`
            : `${plan.productName} should open with one clear promise and then move into proof without losing momentum.`,
    corePoint,
    "Each section uses short headings and compact paragraphs so the page stays readable on mobile.",
  ];
}

function localizedBannerMarkup(plan: ExportDetailPlan, context: LocalizedContext) {
  return plan.bannerPlans
    .map((banner, index) => {
      const title =
        context.locale === "ja-JP"
          ? `バナー案 ${index + 1}`
          : context.locale === "ms-MY"
            ? `Cadangan banner ${index + 1}`
            : `Banner concept ${index + 1}`;
      const mainCopy = maybeLocalizedDetail(
        banner.mainCopy,
        context,
        context.locale === "ja-JP"
          ? `${plan.productName}の価値を一言で見せる短い見出し`
          : context.locale === "ms-MY"
            ? `Tajuk ringkas yang menunjukkan nilai utama ${plan.productName}`
            : `A short headline that shows the core value of ${plan.productName}`
      );
      const subCopy = maybeLocalizedDetail(
        banner.subCopy,
        context,
        context.locale === "ja-JP"
          ? "短い補足文で使用価値と信頼感を支えます。"
          : context.locale === "ms-MY"
            ? "Kapsyen ringkas menyokong kegunaan dan kepercayaan produk."
            : "A short support line reinforces use value and trust."
      );
      const imageDirection = maybeLocalizedDetail(
        banner.imageDirection,
        context,
        context.locale === "ja-JP"
          ? "商品が最初に見える構図で、テキストは余白に短く配置します。"
          : context.locale === "ms-MY"
            ? "Susun atur mesti mengekalkan produk sebagai fokus utama dan teks pada ruang kosong."
            : "Keep the product as the first focal point and place text in clean negative space."
      );

      return `
      <div class="market-card">
        <h3>${escapeHtml(title)}</h3>
        <ul>${listItems([
          `${context.locale === "ja-JP" ? "メインコピー" : context.locale === "ms-MY" ? "Main copy" : "Main copy"}: ${mainCopy}`,
          `${context.locale === "ja-JP" ? "サブコピー" : context.locale === "ms-MY" ? "Sub copy" : "Sub copy"}: ${subCopy}`,
          `${context.locale === "ja-JP" ? "CTA" : "CTA"}: ${banner.cta}`,
          `${context.locale === "ja-JP" ? "画像指示" : context.locale === "ms-MY" ? "Arahan imej" : "Image direction"}: ${imageDirection}`,
        ])}</ul>
      </div>`;
    })
    .join("");
}

function localizedImageApplicationMarkup(
  plans: ExportImageRecommendation[],
  context: LocalizedContext
) {
  return plans
    .map(
      (item) => `
      <div class="market-card">
        <h3>${escapeHtml(item.imageNumber)}</h3>
        <ul>${listItems([
          `${context.locale === "ja-JP" ? "画像用途" : context.locale === "ms-MY" ? "Kegunaan imej" : "Image usage"}: ${item.imageUsage}`,
          `${context.locale === "ja-JP" ? "推奨セクション" : context.locale === "ms-MY" ? "Seksyen disyorkan" : "Recommended section"}: ${item.recommendedSection}`,
          `${context.locale === "ja-JP" ? "メインコピー" : context.locale === "ms-MY" ? "Main copy" : "Main copy"}: ${item.mainCopy}`,
          `${context.locale === "ja-JP" ? "サブコピー" : context.locale === "ms-MY" ? "Sub copy" : "Sub copy"}: ${item.subCopy}`,
          `CTA: ${item.cta}`,
          `${context.locale === "ja-JP" ? "テキスト配置" : context.locale === "ms-MY" ? "Kedudukan teks" : "Text placement"}: ${item.textPlacement}`,
        ])}</ul>
      </div>`
    )
    .join("");
}

function localizedTrustInfoMarkup(
  input: ProjectInputState,
  context: LocalizedContext
) {
  const trust = normalizeProjectTrustInfo(input.trust);
  const entries = [
    {
      key:
        context.locale === "ja-JP"
          ? "原産地"
          : context.locale === "ms-MY"
            ? "Asal produk"
            : "Origin",
      value: trust.origin,
    },
    {
      key:
        context.locale === "ja-JP"
          ? "製造国"
          : context.locale === "ms-MY"
            ? "Negara pembuatan"
            : "Manufacturing country",
      value: trust.manufactureCountry,
    },
    {
      key:
        context.locale === "ja-JP"
          ? "認証"
          : context.locale === "ms-MY"
            ? "Pensijilan"
            : "Certifications",
      value: trust.certifications,
    },
    {
      key:
        context.locale === "ja-JP"
          ? "試験資料"
          : context.locale === "ms-MY"
            ? "Laporan ujian"
            : "Test reports",
      value: trust.testReports,
    },
    {
      key:
        context.locale === "ja-JP"
          ? "特許"
          : context.locale === "ms-MY"
            ? "Paten"
            : "Patents",
      value: trust.patents,
    },
    { key: "MOQ", value: trust.moq },
    {
      key:
        context.locale === "ja-JP"
          ? "納期"
          : context.locale === "ms-MY"
            ? "Masa penghantaran"
            : "Lead time",
      value: trust.leadTime,
    },
    { key: "OEM/ODM", value: trust.oemOdm },
    {
      key:
        context.locale === "ja-JP"
          ? "パッケージ"
          : context.locale === "ms-MY"
            ? "Pembungkusan"
            : "Packaging",
      value: trust.packaging,
    },
    {
      key:
        context.locale === "ja-JP"
          ? "輸出実績"
          : context.locale === "ms-MY"
            ? "Rekod eksport"
            : "Export history",
      value: trust.exportHistory,
    },
  ].filter((item) => item.value?.trim());

  if (entries.length === 0) {
    return `<p>${
      context.locale === "ja-JP"
        ? "原産地、認証、MOQ、納期、OEM/ODM、包装、輸出実績は公開前に実資料で確定してください。"
        : context.locale === "ms-MY"
          ? "Asal produk, pensijilan, MOQ, masa penghantaran, OEM/ODM, pembungkusan, dan rekod eksport perlu disahkan sebelum diterbitkan."
          : "Origin, certifications, MOQ, lead time, OEM/ODM, packaging, and export history should be confirmed before publishing."
    }</p>`;
  }

  return `<ul>${listItems(entries.map((item) => `${item.key}: ${item.value}`))}</ul>`;
}

function buildLocalizedExportHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  imageUrls: string[],
  context: LocalizedContext,
  plan: ExportDetailPlan,
  orchestrationPlan: ExpertOrchestrationPlan | undefined,
  draftHtml?: string
) {
  const headline = localizeHeading(plan, context, draftHtml);
  const lead = localizeLead(plan, context, draftHtml);
  const metaDescription = localizedMetaDescription(plan, context);
  const sections = buildLocalizedMarketingSections(plan, context);
  const trustSection = buildLocalizedTrustSection(input, context);
  if (trustSection) {
    sections.splice(Math.max(sections.length - 2, 1), 0, trustSection);
  }

  return renderMarketingArticle(
    projectId,
    LOCALIZED_EXPORT_VERSION,
    context.locale,
    metaDescription,
    `${context.brandName} · ${context.market} · ${context.subcategory}`,
    context.brandColor,
    sections[sections.length - 1]?.cta || context.cta,
    sections,
    context.locale === "ja-JP"
      ? "商品ビジュアル"
      : context.locale === "ms-MY"
        ? "Visual produk"
        : "Product visuals",
    imageMarkup(imageUrls, context, sections)
  );

  const analysisLines = localizedAnalysisLines(plan, extracts, context);
  const benchmarkLines = localizedBenchmarkLines(plan, context);
  const buyerLines = localizedBuyerPoints(input, plan, context);
  const consumerLines = localizedConsumerCopy(input, plan, context);
  const imageOverlay =
    context.locale === "ja-JP"
      ? plan.track === "cosmetics"
        ? {
            headline: "商品ビジュアルに、短く上質な日本語コピーを重ねます。",
            caption: "化粧品らしい清潔感を保ちながら、商品が最初に見える構図に整えます。",
          }
        : plan.track === "food"
          ? {
              headline: "商品ビジュアルに、味や印象が伝わる短い日本語コピーを重ねます。",
              caption: "食の魅力と原産地信頼が同時に伝わる構図で、商品を主役に見せます。",
            }
          : plan.track === "daily-essentials"
            ? {
                headline: "商品ビジュアルに、使いやすさが伝わる短い日本語コピーを重ねます。",
                caption: "生活導線の中で自然に見える構図に整え、商品を主役に保ちます。",
              }
            : plan.track === "industrial"
              ? {
                  headline: "商品ビジュアルに、用途と性能が伝わる短い日本語コピーを重ねます。",
                  caption: "仕様確認の邪魔にならないよう、情報整理された構図で商品を主役に見せます。",
                }
              : {
                  headline: "商品ビジュアルに、短く強い日本語コピーを重ねます。",
                  caption: "製品が最初に見える構図で、詳細ページ用の可読性を確保します。",
                }
      : context.locale === "ms-MY"
        ? plan.track === "cosmetics"
          ? {
              headline: "Visual produk disusun dengan copy kecantikan ringkas yang mudah dibaca.",
              caption: "Produk kekal sebagai fokus utama dengan nada premium dan bersih.",
            }
          : plan.track === "food"
            ? {
                headline: "Visual produk disusun dengan copy ringkas yang menonjolkan rasa dan keyakinan.",
                caption: "Produk kekal sebagai fokus utama dengan ruang untuk mesej asal produk dan pengedaran.",
              }
            : plan.track === "daily-essentials"
              ? {
                  headline: "Visual produk disusun dengan copy ringkas yang menonjolkan kemudahan harian.",
                  caption: "Produk kekal sebagai fokus utama dengan ruang untuk mesej penggunaan berulang.",
                }
              : plan.track === "industrial"
                ? {
                    headline: "Visual produk disusun dengan copy ringkas yang menonjolkan aplikasi dan prestasi.",
                    caption: "Produk kekal sebagai fokus utama dengan ruang untuk mesej teknikal yang padat.",
                  }
                : {
                    headline: "Visual produk disusun untuk bacaan mudah dalam Bahasa Melayu.",
                    caption: "Produk kekal sebagai fokus utama, dengan ruang untuk copy tempatan yang ringkas.",
                  }
        : plan.track === "cosmetics"
          ? {
              headline: "Product visuals are arranged for short, premium beauty copy.",
              caption: "The product stays first in frame with a cleaner, more premium beauty tone.",
            }
          : plan.track === "food"
            ? {
                headline: "Product visuals are arranged for short food-focused copy.",
                caption: "The product stays first in frame with room for taste and origin-led messaging.",
              }
            : plan.track === "daily-essentials"
              ? {
                  headline: "Product visuals are arranged for short daily-use copy.",
                  caption: "The product stays first in frame with room for convenience-led messaging.",
                }
              : plan.track === "industrial"
                ? {
                    headline: "Product visuals are arranged for short application-led copy.",
                    caption: "The product stays first in frame with room for compact technical messaging.",
                  }
                : {
                    headline: "Product visuals are arranged for short, readable local copy.",
                    caption: "The product stays first in the frame with clean space for localized text.",
                  };

  const analysisTitle =
    context.locale === "ja-JP"
      ? "市場分析とベンチマーク"
      : context.locale === "ms-MY"
        ? "Analisis pasaran dan penanda aras"
        : "Market analysis and benchmarking";
  const valueTitle =
    context.locale === "ja-JP"
      ? "コアバリュー構成"
      : context.locale === "ms-MY"
        ? "Struktur nilai teras"
        : "Core value structure";
  const buyerTitle =
    context.locale === "ja-JP"
      ? "バイヤー向けセールスポイント"
      : context.locale === "ms-MY"
        ? "Poin jualan untuk pembeli"
        : "Buyer-facing sales points";
  const consumerTitle =
    context.locale === "ja-JP"
      ? "消費者向け詳細コピー"
      : context.locale === "ms-MY"
        ? "Copy halaman untuk pengguna"
        : "Consumer-facing detail page copy";
  const bannerTitle =
    context.locale === "ja-JP"
      ? "バナーコピーと画像指示"
      : context.locale === "ms-MY"
        ? "Copy banner dan arahan imej"
        : "Banner copy and image direction";
  const imagePlanTitle =
    context.locale === "ja-JP"
      ? "画像活用プラン"
      : context.locale === "ms-MY"
        ? "Pelan penggunaan imej"
        : "Image application plan";
  const trustTitle =
    context.locale === "ja-JP"
      ? "信頼情報"
      : context.locale === "ms-MY"
        ? "Maklumat kepercayaan"
        : "Trust information";
  const sourceTitle =
    context.locale === "ja-JP"
      ? "参考ソース"
      : context.locale === "ms-MY"
        ? "Sumber rujukan"
        : "Source references";
  const metaTitle =
    context.locale === "ja-JP"
      ? "メタディスクリプション"
      : context.locale === "ms-MY"
        ? "Meta description"
        : "Meta description";

  return `
<article class="kexport-page" data-kexport-locale="${context.locale}" data-kexport-version="v12-category-engine" data-kexport-project-id="${escapeHtml(projectId)}" data-kexport-meta-description="${escapeHtml(metaDescription)}">
  <section class="hero" style="border-color:${context.brandColor}">
    <p class="eyebrow">${escapeHtml(`${context.brandName} · ${plan.targetMarket} · ${plan.category}`)}</p>
    <h1>${escapeHtml(headline)}</h1>
    <p class="lead">${escapeHtml(lead)}</p>
    <a class="cta" href="#contact" style="background:${context.brandColor}">${context.cta}</a>
  </section>

  <section class="market-card">
    <h2>${escapeHtml(analysisTitle)}</h2>
    <ul>${listItems([...analysisLines, ...benchmarkLines])}</ul>
  </section>

  <section>
    <h2>${escapeHtml(valueTitle)}</h2>
    <div data-kexport-layout-mode="grid" data-kexport-grid-columns="2" data-kexport-gap="18">
      ${localizedCoreValueMarkup(input, plan, context)}
    </div>
  </section>

  <section class="market-card">
    <h2>${escapeHtml(buyerTitle)}</h2>
    <ul>${listItems(buyerLines)}</ul>
  </section>

  <section>
    <h2>${escapeHtml(consumerTitle)}</h2>
    ${consumerLines.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
  </section>

  <section class="market-card">
    <h2>${escapeHtml(metaTitle)}</h2>
    <p>${escapeHtml(metaDescription)}</p>
  </section>

  <section>
    <h2>${escapeHtml(bannerTitle)}</h2>
    <div data-kexport-layout-mode="grid" data-kexport-grid-columns="2" data-kexport-gap="18">
      ${localizedBannerMarkup(plan, context)}
    </div>
  </section>

  <section>
    <h2>${escapeHtml(
      context.locale === "ja-JP"
        ? "ローカライズ済み商品ビジュアル"
        : context.locale === "ms-MY"
          ? "Visual produk berlokalisasi"
          : "Localized product visuals"
    )}</h2>
    ${imageMarkup(imageUrls, context, {
      headline: imageOverlay.headline,
      lead: "",
      benefitMessages: [],
      advertisingParagraphs: [],
      imageHeadline: imageOverlay.headline,
      imageCaption: imageOverlay.caption,
      imageNotes: [],
    })}
  </section>

  <section>
    <h2>${escapeHtml(imagePlanTitle)}</h2>
    <div data-kexport-layout-mode="grid" data-kexport-grid-columns="2" data-kexport-gap="18">
      ${localizedImageApplicationMarkup(plan.uploadedImagePlans, context)}
    </div>
  </section>

  <section class="market-card">
    <h2>${escapeHtml(trustTitle)}</h2>
    ${localizedTrustInfoMarkup(input, context)}
  </section>

  <section>
    <h2>${escapeHtml(sourceTitle)}</h2>
    <ul>${linkMarkup(extracts, context)}</ul>
    <ul>${fileMarkup(
      input,
      context.locale === "ja-JP"
        ? "参考ファイルはまだありません。"
        : context.locale === "ms-MY"
          ? "Belum ada fail rujukan."
          : "No source files uploaded yet.",
      context
    )}</ul>
  </section>

  ${
    orchestrationPlan
      ? `<section>
    <h2>${escapeHtml(
      context.locale === "ja-JP"
        ? "公開前チェック"
        : context.locale === "ms-MY"
          ? "Semakan sebelum terbit"
          : "Pre-publish checks"
    )}</h2>
    ${postingPackageMarkup(orchestrationPlan, context)}
  </section>`
      : ""
  }
</article>`;
}

function imageMarkup(
  imageUrls: string[],
  context: LocalizedContext,
  localizedDraftOrSections?: LocalizedDraftContent | MarketingPageSection[]
) {
  const sections = Array.isArray(localizedDraftOrSections)
    ? localizedDraftOrSections
    : localizedDraftOrSections
      ? [
          {
            id: "visual",
            title:
              context.locale === "ja-JP"
                ? "商品ビジュアル"
                : context.locale === "ms-MY"
                  ? "Visual produk"
                  : "Product visual",
            headline: localizedDraftOrSections.imageHeadline,
            subheadline: localizedDraftOrSections.imageCaption,
            bullets: localizedDraftOrSections.imageNotes,
            cta: context.cta,
          },
        ]
      : undefined;

  return renderGeneratedImageCards(imageUrls, sections, {
    altPrefix: `${context.subcategory} visual`,
    brandColor: context.brandColor,
    fallbackCta: context.cta,
    localized: true,
  });
}

function koreanDraftImageMarkup(
  imageUrls: string[],
  sections?: MarketingPageSection[],
  brandColor = "#6d5dfc"
) {
  return renderGeneratedImageCards(imageUrls, sections, {
    altPrefix: "\uc791\uc5c5\uc6a9 \uc81c\ud488 \uc774\ubbf8\uc9c0",
    brandColor,
    fallbackCta: "\uc790\uc138\ud788 \ubcf4\uae30",
  });
}

function linkMarkup(extracts: LinkExtract[], context: LocalizedContext) {
  if (extracts.length === 0) {
    if (context.locale === "ja-JP") {
      return "<li>\u5546\u54c1\u30ea\u30f3\u30af\u304c\u306a\u3044\u5834\u5408\u3067\u3082\u3001\u30a2\u30c3\u30d7\u30ed\u30fc\u30c9\u3055\u308c\u305f\u753b\u50cf\u3068\u8a2d\u5b9a\u3092\u3082\u3068\u306b\u65e5\u672c\u5411\u3051\u306e\u5e83\u544a\u6587\u3092\u4f5c\u6210\u3057\u307e\u3059\u3002</li>";
    }

    return context.locale === "ms-MY"
      ? "<li>Tiada pautan produk diberikan. Kandungan ini dibina daripada tetapan projek dan fail yang dimuat naik.</li>"
      : "<li>No product links were provided. This draft was built from project settings and uploaded files.</li>";
  }

  return extracts
    .map((item, index) => {
      if (context.locale === "ja-JP") {
        return `
          <li>
            <strong>\u88fd\u54c1\u60c5\u5831\u30da\u30fc\u30b8 ${index + 1}</strong><br />
            <a href="${escapeHtml(item.url)}">\u5546\u54c1\u30da\u30fc\u30b8\u3092\u78ba\u8a8d</a><br />
            <span>\u62bd\u51fa\u3057\u305f\u60c5\u5831\u3092\u3082\u3068\u306b\u3001\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u5411\u3051\u306e\u8a00\u8449\u306b\u518d\u69cb\u6210\u3057\u3066\u3044\u307e\u3059\u3002</span>
          </li>`;
      }

      const title = isSafeSourceText(item.title, context)
        ? cleanTitle(item.title) || item.host
        : context.locale === "ms-MY"
          ? `Sumber produk daripada ${item.host}`
          : `Product source from ${item.host}`;
      const description = isSafeSourceText(item.description, context)
        ? item.description
        : context.locale === "ms-MY"
          ? "Kandungan sumber perlu disemak dan ditulis semula dalam Bahasa Melayu sebelum digunakan."
          : "Source content should be reviewed and rewritten for the target market before publishing.";

      return `
          <li>
            <strong>${escapeHtml(title)}</strong><br />
            <a href="${escapeHtml(item.url)}">${escapeHtml(item.url)}</a><br />
            <span>${escapeHtml(description)}</span>
          </li>`;
    })
    .join("");
}

function fileMarkup(
  input: ProjectInputState,
  emptyText: string,
  context: LocalizedContext
) {
  return (
    input.files
      .map((file, index) => {
        if (context.locale === "ja-JP") {
          return `<li>\u53c2\u8003\u30d5\u30a1\u30a4\u30eb ${index + 1} (${escapeHtml(file.size)})</li>`;
        }

        return context.locale === "ms-MY"
          ? `<li>Fail sumber ${index + 1} (${escapeHtml(file.size)})</li>`
          : `<li>Source file ${index + 1} (${escapeHtml(file.size)})</li>`;
      })
      .join("") || `<li>${emptyText}</li>`
  );
}

function listItems(items: string[]) {
  return items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function splitInputLines(value: string | undefined) {
  const source = (value || "").trim();
  if (!source) return [];

  const initial = source
    .split(/\r?\n|•|·|;+/)
    .map((item) => item.replace(/^\s*[-*]\s*/, "").trim())
    .filter(Boolean);

  if (initial.length > 1) return initial;

  return source
    .split(/,\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function firstNonEmpty(...values: Array<string | undefined>) {
  return values.find((value) => value && value.trim())?.trim() || "";
}

function safeRawValue(value: string | undefined, fallback: string) {
  const normalized = value?.trim();
  return normalized ? normalized : fallback;
}

function summarizeSourceText(
  extract: LinkExtract | undefined,
  fallback: string
) {
  if (!extract) return fallback;

  const title = cleanTitle(extract.title || "");
  const description = stripHtml(extract.description || "");
  if (title && description && !/No description was found/i.test(description)) {
    return `${title}: ${description}`;
  }

  return title || description || fallback;
}

function detectProductTrack(sourceSignal: string): CategoryTrack {
  const lower = sourceSignal.toLowerCase();
  const cosmetics =
    /cosmetic|beauty|skincare|skin care|serum|cream|toner|mask|cleansing|cleanser|powder wash|foam wash|화장품|클렌징|세안|스킨|세럼|크림|토너|마스크/.test(
      lower
    );
  const food =
    /food|drink|beverage|snack|kimchi|sauce|tea|coffee|식품|음료|김치|소스|차/.test(
      lower
    );
  const dailyEssentials =
    /daily|household|home care|detergent|cleaning|sanitary|wipes|toothpaste|kitchen|bathroom|생활용품|생필품|세제|청소|주방|위생|칫솔|칫약|물티슈/.test(
      lower
    );
  const industrial =
    /machine|industrial|component|device|equipment|sensor|material|hardware|부품|기계|장비|센서|자재|산업재/.test(
      lower
    );

  if (cosmetics) return "cosmetics";
  if (food) return "food";
  if (dailyEssentials) return "daily-essentials";
  if (industrial) return "industrial";
  return "general";
}

function getCategoryTemplateProfile(track: CategoryTrack): CategoryTemplateProfile {
  if (track === "cosmetics") {
    return {
      track,
      nameKo: "화장품 수출 상세페이지",
      buyerFocusKo: "성분 신뢰, 인증, 패키지 대응, OEM/ODM, 반복 구매 가능성",
      consumerFocusKo: "사용감, 피부 인상, 루틴 적합성, 프리미엄 무드",
      bannerToneKo: "맑고 고급스럽고 과장 없는 뷰티 톤",
      proofFocusKo: "인증, 시험 자료, 패키지 라벨 대응, MOQ",
      pageStructureReasonKo:
        "화장품은 첫인상과 신뢰의 균형이 가장 중요하므로, 히어로-핵심 베네핏-사용 장면-바이어 정보-신뢰 정보 순서가 가장 효율적입니다.",
      pageStructureSectionsKo: [
        "히어로 배너에서 한 줄 약속과 제품컷을 먼저 보여줍니다.",
        "모바일 기준 3단 베네핏 카드로 핵심 사용 가치를 빠르게 읽힙니다.",
        "사용 장면 또는 루틴 적합성 섹션으로 소비자 상상력을 연결합니다.",
        "성분/패키지/인증 정보를 묶은 신뢰 블록으로 의심을 줄입니다.",
        "MOQ, OEM/ODM, 납기를 포함한 바이어용 제안 블록을 별도 배치합니다.",
        "문의 CTA는 샘플 요청과 유통 문의 두 흐름 중 하나로 명확히 정리합니다.",
      ],
      functionalFallbackKo: [
        "핵심 성분, 제형, 사용감은 짧은 카드형 문장으로 먼저 정리합니다.",
        "사용 순서와 루틴 적합성은 모바일에서 한눈에 읽히게 배치합니다.",
      ],
      emotionalFallbackKo: [
        "맑고 정돈된 인상, 부담 없는 사용감, 신뢰감 있는 브랜드 무드를 강조합니다.",
        "현지 소비자가 매일 쓰기 좋은 프리미엄 루틴 제품처럼 느끼도록 설계합니다.",
      ],
      differentiatorFallbackKo: [
        "경쟁 페이지가 효능만 나열하는 구간에서, 우리는 사용감과 신뢰 정보를 함께 보여줍니다.",
        "소비자용 문구와 바이어용 검토 포인트를 분리해 구매와 거래 판단을 동시에 돕습니다.",
      ],
      exportFallbackKo: [
        "인증, 시험 자료, 패키지 라벨 대응 여부를 바이어가 바로 확인할 수 있게 정리합니다.",
        "MOQ, 납기, OEM/ODM 대응 범위는 CTA 직전에서 다시 요약합니다.",
      ],
      buyerFallbackKo: [
        "성분·인증·패키지 대응 범위를 빠르게 확인할 수 있도록 바이어용 카드로 분리합니다.",
        "유통사, 수입사, OEM 문의 흐름을 같은 문단에 섞지 않고 별도 포인트로 보여줍니다.",
      ],
      consumerFallbackKo: [
        "첫 화면에서는 사용감과 인상을 짧고 강하게, 아래에서는 신뢰 정보로 확신을 쌓는 구조가 적합합니다.",
        "과장 대신 매일 쓰기 좋은 인상과 프리미엄 무드를 앞세웁니다.",
      ],
      bannerBlueprintsKo: [
        {
          sectionTitle: "메인 뷰티 히어로 배너",
          mainCopy: "첫 인상에서 맑고 정돈된 무드를 주는 메인 카피",
          subCopy: "제품 제형·사용감·브랜드 신뢰감을 짧게 보완하는 서브 카피",
          imageDirection: "제품컷과 피부/루틴 연상 비주얼을 함께 쓰되, 텍스트는 상단 또는 좌측 여백에 짧게 배치합니다.",
        },
        {
          sectionTitle: "루틴/사용감 배너",
          mainCopy: "매일 쓰기 좋은 루틴 적합성을 강조하는 메인 카피",
          subCopy: "사용 순서나 체감 포인트를 과장 없이 짧게 설명하는 서브 카피",
          imageDirection: "사용 장면 또는 제형 컷을 활용하고, 텍스트는 제품을 가리지 않는 컬러 바 위에 배치합니다.",
        },
        {
          sectionTitle: "바이어 신뢰 배너",
          mainCopy: "인증·패키지·공급 대응력을 한눈에 보여주는 메인 카피",
          subCopy: "MOQ, OEM/ODM, 납기 등 거래 판단 포인트를 짧게 요약하는 서브 카피",
          imageDirection: "패키지컷이나 제품군 컷과 함께 인증/공급 포인트를 카드형으로 배치합니다.",
        },
      ],
    };
  }

  if (track === "food") {
    return {
      track,
      nameKo: "식품 수출 상세페이지",
      buyerFocusKo: "원산지, 인증, 패키징, 유통 대응, 납기, MOQ",
      consumerFocusKo: "맛의 인상, 활용 장면, 식탁 적합성, 선물/재구매 포인트",
      bannerToneKo: "신뢰감 있고 식욕을 자극하되 과장 없는 식품 톤",
      proofFocusKo: "원산지, 인증, 보관/유통 정보, 패키징, 수출 경험",
      pageStructureReasonKo:
        "식품은 맛의 첫인상과 원산지·유통 신뢰를 함께 보여야 하므로, 맛/활용/신뢰/거래 정보를 분리한 구조가 가장 설득력 있습니다.",
      pageStructureSectionsKo: [
        "히어로 배너에서 대표 맛 또는 제품 정체성을 짧게 보여줍니다.",
        "맛·활용 장면·패키징 포인트를 모바일 스크롤 기준으로 나눠 배치합니다.",
        "가정용/선물용/푸드서비스용 등 시장 적합성을 별도 섹션으로 제시합니다.",
        "원산지, 인증, 보관·유통 정보를 모은 신뢰 섹션을 넣습니다.",
        "MOQ, 납기, OEM/ODM, 패키징 대응을 바이어용 블록으로 분리합니다.",
        "샘플 문의 또는 유통 제안 CTA를 마지막에 명확히 배치합니다.",
      ],
      functionalFallbackKo: [
        "맛의 특징, 섭취 방식, 활용 장면을 짧고 분명한 문장으로 정리합니다.",
        "보관, 패키징, 유통 적합성은 바이어가 빠르게 확인할 수 있는 문장으로 제시합니다.",
      ],
      emotionalFallbackKo: [
        "식탁에서 바로 떠오르는 장면과 믿을 수 있는 원산지 인상을 함께 만듭니다.",
        "선물용 또는 재구매용으로도 기억될 수 있게 분위기를 설계합니다.",
      ],
      differentiatorFallbackKo: [
        "경쟁 제품이 단순 제품 소개에 머무는 지점에서, 우리는 활용 장면과 공급 대응력을 함께 보여줍니다.",
        "식품 특성상 맛·원산지·유통 정보를 동시에 잡는 구조로 차별화합니다.",
      ],
      exportFallbackKo: [
        "원산지, 인증, 보관·운송 정보는 바이어 신뢰 형성에 직접 연결되므로 별도 블록으로 정리합니다.",
        "MOQ, 납기, 포장 단위, OEM/ODM 가능 여부는 문의 전환 직전에서 다시 요약합니다.",
      ],
      buyerFallbackKo: [
        "유통사와 바이어는 맛보다 공급 안정성과 원산지 신뢰를 먼저 확인하므로 이 흐름을 반영합니다.",
        "리테일, 선물, 푸드서비스 등 판매 채널별 활용성을 짧게 명시합니다.",
      ],
      consumerFallbackKo: [
        "첫 화면에서는 맛과 인상을, 아래에서는 활용 장면과 신뢰 정보를 쌓는 구성이 적합합니다.",
        "과한 찬양 대신 실제 먹는 장면과 기억되는 차별점을 강조합니다.",
      ],
      bannerBlueprintsKo: [
        {
          sectionTitle: "대표 맛/정체성 배너",
          mainCopy: "첫 화면에서 제품의 맛과 정체성을 바로 이해시키는 메인 카피",
          subCopy: "원산지 또는 핵심 특징을 짧게 덧붙이는 서브 카피",
          imageDirection: "제품과 식탁 활용 장면을 함께 보여주되, 텍스트는 상단 여백에 짧게 배치합니다.",
        },
        {
          sectionTitle: "활용 장면 배너",
          mainCopy: "가정용·선물용·푸드서비스용 등 활용 가치를 보여주는 메인 카피",
          subCopy: "섭취 상황이나 유통 포인트를 짧게 설명하는 서브 카피",
          imageDirection: "먹는 장면 또는 패키지 연출컷을 사용하고 CTA는 하단에 둡니다.",
        },
        {
          sectionTitle: "신뢰/유통 배너",
          mainCopy: "원산지와 공급 대응력을 함께 보여주는 메인 카피",
          subCopy: "인증, MOQ, 납기, 포장 정보를 짧게 정리하는 서브 카피",
          imageDirection: "패키지컷 또는 제품군 컷과 함께 유통 정보를 카드형으로 구성합니다.",
        },
      ],
    };
  }

  if (track === "daily-essentials") {
    return {
      track,
      nameKo: "생활용품 수출 상세페이지",
      buyerFocusKo: "반복 구매성, 포장 단위, 납기, 유통 대응, OEM/ODM",
      consumerFocusKo: "편의성, 위생감, 매일 쓰기 좋은 인상, 반복 사용 이유",
      bannerToneKo: "실용적이고 깔끔하며 신뢰감 있는 생활용품 톤",
      proofFocusKo: "포장 단위, 인증, 위생/소재 정보, 유통 적합성",
      pageStructureReasonKo:
        "생활용품은 사용 편의성과 반복 구매성을 빠르게 납득시키는 것이 중요하므로, 문제-해결-사용 편의-공급 대응 순서가 잘 맞습니다.",
      pageStructureSectionsKo: [
        "히어로에서 무엇이 더 편하고 왜 필요한지 한 줄로 보여줍니다.",
        "생활 속 문제를 해결하는 핵심 포인트를 카드형으로 정리합니다.",
        "사용 장면 또는 Before/After에 가까운 구조로 편의성을 설명합니다.",
        "포장 단위, 인증, 위생/소재 정보를 신뢰 섹션에 모읍니다.",
        "MOQ, 납기, OEM/ODM, 유통 대응력을 바이어용 블록으로 분리합니다.",
        "재구매/대량 문의 CTA를 분명하게 배치합니다.",
      ],
      functionalFallbackKo: [
        "생활 속 불편을 어떻게 줄이는지 짧은 문장으로 바로 보여줍니다.",
        "사용 방법과 관리 편의성은 모바일에서도 훑기 쉬운 문장으로 정리합니다.",
      ],
      emotionalFallbackKo: [
        "매일 쓰기 편하고 깔끔한 인상을 주는 생활 리듬 중심의 무드를 만듭니다.",
        "실용적이지만 저가형이 아닌 믿을 만한 생활용품 이미지를 강조합니다.",
      ],
      differentiatorFallbackKo: [
        "경쟁 제품이 기능만 말하는 부분에서, 우리는 편의성과 반복 사용 이유를 함께 보여줍니다.",
        "사용 장면과 공급 대응력을 함께 제시해 실구매와 거래 판단을 동시에 돕습니다.",
      ],
      exportFallbackKo: [
        "포장 단위, 납기, OEM/ODM, 위생/소재 정보는 리테일 바이어가 바로 확인할 수 있게 정리합니다.",
        "반복 발주를 고려한 공급 대응 메시지를 CTA 근처에서 다시 강조합니다.",
      ],
      buyerFallbackKo: [
        "리테일/유통 바이어가 바로 확인할 포장, 납기, 생산 대응 범위를 먼저 보여줍니다.",
        "생활용품은 반복 발주 관점이 중요하므로 공급 안정성 메시지를 강화합니다.",
      ],
      consumerFallbackKo: [
        "사용이 쉬운 이유를 첫 화면에서 이해시키고, 아래에서 반복 사용 이유를 쌓는 구성이 좋습니다.",
        "위생감과 실용성을 중심으로 과장 없이 짧게 읽히는 흐름이 적합합니다.",
      ],
      bannerBlueprintsKo: [
        {
          sectionTitle: "생활 편의 히어로 배너",
          mainCopy: "생활 속 문제를 더 쉽게 해결하는 한 줄 메인 카피",
          subCopy: "사용 편의성과 위생감을 짧게 설명하는 서브 카피",
          imageDirection: "사용 장면 또는 제품 단독컷을 활용하고 텍스트는 좌상단 여백에 짧게 배치합니다.",
        },
        {
          sectionTitle: "반복 사용 포인트 배너",
          mainCopy: "왜 계속 쓰게 되는지 보여주는 메인 카피",
          subCopy: "정리·보관·휴대·관리 편의성을 짧게 보조하는 서브 카피",
          imageDirection: "라이프스타일컷과 패키지컷을 섞어 쓰고, 텍스트는 하단 바에 배치합니다.",
        },
        {
          sectionTitle: "유통 대응 배너",
          mainCopy: "리테일과 유통사 검토에 필요한 공급 대응력 메인 카피",
          subCopy: "MOQ, 납기, 포장 단위를 짧게 요약하는 서브 카피",
          imageDirection: "패키지 또는 제품군 컷과 함께 유통 포인트를 카드형으로 배치합니다.",
        },
      ],
    };
  }

  if (track === "industrial") {
    return {
      track,
      nameKo: "산업재 수출 상세페이지",
      buyerFocusKo: "스펙, 적용처, 인증, 테스트, 납기, 생산 대응, 기술 신뢰",
      consumerFocusKo: "도입 효과, 사용 환경 적합성, 안정감 있는 기술 이미지",
      bannerToneKo: "정확하고 기술 신뢰도가 높은 B2B 산업재 톤",
      proofFocusKo: "스펙, 테스트 자료, 인증, 적용 산업, 납기, OEM/ODM 또는 커스터마이징",
      pageStructureReasonKo:
        "산업재는 감성 표현보다 스펙과 적용처, 테스트 신뢰가 우선이므로, 기술 포인트와 공급 대응력을 빠르게 읽히는 구조가 가장 중요합니다.",
      pageStructureSectionsKo: [
        "히어로에서 적용처와 핵심 성능을 한 줄로 압축해 보여줍니다.",
        "핵심 스펙과 적용 산업을 카드 또는 2열 구조로 빠르게 정리합니다.",
        "테스트/인증/기술 신뢰 자료를 별도 증빙 섹션으로 분리합니다.",
        "납기, MOQ, 커스터마이징/OEM 대응을 바이어용 블록으로 제시합니다.",
        "도입 효과 또는 현장 적용 장면을 통해 실사용 맥락을 설명합니다.",
        "견적/샘플/기술 문의 CTA를 마지막에 명확히 둡니다.",
      ],
      functionalFallbackKo: [
        "핵심 스펙과 적용 환경은 첫 화면 아래에서 바로 비교 가능하게 정리합니다.",
        "성능 설명은 추상 표현보다 적용처와 검증 포인트 중심으로 씁니다.",
      ],
      emotionalFallbackKo: [
        "산업재라도 첫인상에서는 기술 신뢰와 안정감이 느껴지도록 톤을 맞춥니다.",
        "복잡한 기술 설명을 짧고 신뢰감 있는 문장으로 압축합니다.",
      ],
      differentiatorFallbackKo: [
        "경쟁 제품이 스펙 나열에 그치는 부분에서, 우리는 적용처와 공급 대응력까지 함께 보여줍니다.",
        "기술적 근거와 거래 준비도를 같은 페이지 안에서 빠르게 확인할 수 있게 설계합니다.",
      ],
      exportFallbackKo: [
        "테스트 자료, 인증, 납기, 생산 대응 범위는 바이어용 블록에서 바로 찾을 수 있게 합니다.",
        "스펙-적용처-검증-거래 조건의 흐름이 끊기지 않도록 구성합니다.",
      ],
      buyerFallbackKo: [
        "기술 검토와 구매 검토를 동시에 진행할 수 있도록 스펙과 거래 정보를 분리 배치합니다.",
        "샘플, 테스트, 견적 문의 흐름을 명확히 제시해 기술 문의 전환을 높입니다.",
      ],
      consumerFallbackKo: [
        "최종 사용자 또는 현장 담당자가 도입 효과를 빠르게 이해할 수 있는 구조가 중요합니다.",
        "과장된 표현 대신 적용 환경과 신뢰 근거를 우선하는 문장 흐름이 적합합니다.",
      ],
      bannerBlueprintsKo: [
        {
          sectionTitle: "핵심 성능 히어로 배너",
          mainCopy: "적용처와 핵심 성능을 한 줄로 압축한 메인 카피",
          subCopy: "스펙 또는 검증 포인트를 짧게 보조하는 서브 카피",
          imageDirection: "제품컷 또는 적용 현장 컷을 사용하고, 텍스트는 상단 좌측에 정돈해 배치합니다.",
        },
        {
          sectionTitle: "적용처/도입 효과 배너",
          mainCopy: "도입 후 어떤 문제를 해결하는지 보여주는 메인 카피",
          subCopy: "적용 산업과 사용 환경을 짧게 설명하는 서브 카피",
          imageDirection: "적용 장면 또는 다이어그램형 비주얼과 함께 텍스트를 2열 구성으로 배치합니다.",
        },
        {
          sectionTitle: "기술 신뢰/거래 배너",
          mainCopy: "테스트·인증·생산 대응력을 함께 보여주는 메인 카피",
          subCopy: "납기, MOQ, 커스터마이징 범위를 요약하는 서브 카피",
          imageDirection: "제품군 컷 또는 스펙 카드와 함께 증빙 포인트를 카드형으로 배치합니다.",
        },
      ],
    };
  }

  return {
    track,
    nameKo: "범용 수출 상세페이지",
    buyerFocusKo: "거래 신뢰, 공급 대응, MOQ, 납기, 패키징",
    consumerFocusKo: "핵심 가치, 첫인상, 사용 장면, 재구매 이유",
    bannerToneKo: "간결하고 신뢰감 있는 범용 수출 톤",
    proofFocusKo: "원산지, 인증, 거래 조건, 유통 대응",
    pageStructureReasonKo:
      "범용 제품은 핵심 가치와 거래 대응력을 빠르게 읽히게 해야 하므로, 베네핏과 신뢰 정보를 짧은 블록으로 반복하는 구조가 적합합니다.",
    pageStructureSectionsKo: [
      "히어로에서 핵심 가치 한 줄을 먼저 보여줍니다.",
      "기능적 가치와 감성적 가치를 나눠 핵심 포인트를 정리합니다.",
      "신뢰 정보와 거래 조건을 별도 블록으로 분리합니다.",
      "사용 장면 또는 적용 사례를 통해 이해를 돕습니다.",
      "바이어용 제안 포인트를 마지막 CTA 직전에서 다시 요약합니다.",
      "문의 CTA는 명확하고 단일하게 유지합니다.",
    ],
    functionalFallbackKo: [
      "핵심 스펙과 사용 가치를 짧은 카드형 문장으로 먼저 제시합니다.",
      "기능 설명은 과장 대신 사용 장면과 구매 판단 포인트 중심으로 정리합니다.",
    ],
    emotionalFallbackKo: [
      "복잡한 설명보다 첫인상에서 고급감과 신뢰감이 느껴지는 카피 톤을 유지합니다.",
      "선물용, 재구매용, 일상 사용용 등 감성 접점을 짧고 명확하게 제시합니다.",
    ],
    differentiatorFallbackKo: [
      "경쟁 페이지가 기능 설명만 나열하는 지점에서, 우리는 시장 맞춤 메시지와 신뢰 정보를 함께 제시합니다.",
      "소비자용 문구와 바이어용 문구를 분리해 한 페이지 안에서 두 관점을 동시에 만족시키는 구조로 갑니다.",
    ],
    exportFallbackKo: [
      "MOQ는 바이어 상담 전환에 직접 영향을 주므로 별도 블록으로 분리해 제시하는 것이 적합합니다.",
      "납기, 포장, OEM/ODM 대응 범위는 비교 검토 시 빠지지 않도록 신뢰 정보와 묶어 제시합니다.",
    ],
    buyerFallbackKo: [
      "제품 메시지와 공급 정보를 분리해 제시하면 바이어 검토 속도가 빨라집니다.",
      "원산지, 제조국, 인증, MOQ, 납기, OEM/ODM은 CTA 직전에서 한 번 더 요약합니다.",
    ],
    consumerFallbackKo: [
      "핵심 베네핏, 사용 장면, 신뢰 정보, 문의 유도까지 하나의 흐름으로 이어지도록 문장을 구성합니다.",
      "첫 화면에서 이해되고 아래로 스크롤할수록 신뢰가 쌓이게 설계합니다.",
    ],
    bannerBlueprintsKo: [
      {
        sectionTitle: "메인 히어로 배너",
        mainCopy: "시장에 맞는 핵심 가치 한 줄 메인 카피",
        subCopy: "차별점과 신뢰를 짧게 덧붙이는 서브 카피",
        imageDirection: "제품이 가장 먼저 보이도록 중앙 또는 좌우 1/3 지점에 배치합니다.",
      },
      {
        sectionTitle: "핵심 베네핏 배너",
        mainCopy: "기능적 가치와 감성적 가치를 함께 보여주는 메인 카피",
        subCopy: "사용 장면, 편의성, 신뢰감을 보조하는 서브 카피",
        imageDirection: "사용컷 또는 제품 보조컷을 활용하고 텍스트는 상단 여백에 둡니다.",
      },
      {
        sectionTitle: "바이어 설득 배너",
        mainCopy: "공급 대응력과 신뢰 정보를 함께 보여주는 메인 카피",
        subCopy: "MOQ, 납기, OEM/ODM, 패키징을 요약하는 서브 카피",
        imageDirection: "패키지컷 또는 제품군 컷과 함께 신뢰 정보를 카드형으로 배치합니다.",
      },
    ],
  };
}

function getImageModeLabel(mode: ImageTaskMode) {
  if (mode === "analysis-only") return "기존 이미지 분석 중심";
  if (mode === "prompt-only") return "이미지 재구성용 프롬프트 중심";
  if (mode === "generate-banner") return "새 배너 생성 연결 포함";
  return "배너 문구 및 카피 중심";
}

function buildTrustInfoLines(
  trust: ProjectTrustInfo,
  requiredTrustElements: string[]
) {
  const lines = [
    trust.origin ? `원산지: ${trust.origin}` : "",
    trust.manufactureCountry ? `제조국: ${trust.manufactureCountry}` : "",
    trust.certifications ? `인증: ${trust.certifications}` : "",
    trust.testReports ? `시험 성적/검증 자료: ${trust.testReports}` : "",
    trust.patents ? `특허/등록 지식재산: ${trust.patents}` : "",
    trust.moq ? `MOQ: ${trust.moq}` : "",
    trust.leadTime ? `납기: ${trust.leadTime}` : "",
    trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "",
    trust.packaging ? `패키징: ${trust.packaging}` : "",
    trust.exportHistory ? `수출 이력: ${trust.exportHistory}` : "",
    ...requiredTrustElements.map((item) => `필수 반영 요소: ${item}`),
  ].filter(Boolean);

  return lines.length > 0
    ? lines
    : [
        "신뢰 정보는 원산지, 제조국, 인증, MOQ, 납기, OEM/ODM, 패키징, 수출 이력 순으로 정리하는 구성이 적합합니다.",
        "현재 세부 증빙 수치가 부족한 항목은 바이어 제안 전에 반드시 실자료 기준으로 보강하는 흐름이 안전합니다.",
      ];
}

function inferImageUsage(fileName: string, index: number) {
  const lower = fileName.toLowerCase();
  if (/ingredient|성분|원료/.test(lower)) return "성분컷";
  if (/package|pack|box|label|패키지/.test(lower)) return "패키지컷";
  if (/life|model|scene|사용|라이프/.test(lower)) return "라이프스타일컷";
  if (/detail|close|texture|zoom|디테일/.test(lower)) return "디테일컷";
  return index === 0 ? "제품컷" : "사용장면컷";
}

function buildUploadedImagePlans(
  input: ProjectInputState,
  productName: string,
  targetMarket: string,
  targetCustomer: string,
  track: CategoryTrack
): ExportImageRecommendation[] {
  const imageFiles = input.files.filter((file) => file.type === "image");
  const profile = getCategoryTemplateProfile(track);
  if (imageFiles.length === 0) {
    return [
      {
        imageNumber: "이미지 없음",
        imageUsage: "추가 업로드 필요",
        recommendedSection: "Hero visual 또는 핵심 베네핏 섹션",
        mainCopy: `${targetMarket} 시장에서 바로 이해되는 메인 제품컷 확보 권장`,
        subCopy: "텍스트 없는 원본 제품컷을 먼저 확보하면 현지 언어 배너 전환이 가장 안정적입니다.",
        cta: "원본 이미지 확보 후 재편집",
        textPlacement: "상단 또는 좌측 여백",
        designTone: profile.bannerToneKo,
        localizedLanguageMode: "텍스트 없는 원본 우선, 현지 언어 카피는 별도 레이어 권장",
        prompt: `${productName} product hero banner for ${targetMarket}, premium commercial lighting, mobile detail page ratio, clean background, no embedded text, space for localized headline`,
      },
    ];
  }

  return imageFiles.map((file, index) => {
    const usage = inferImageUsage(file.name, index);
    const section =
      usage === "제품컷"
        ? "Hero banner"
        : usage === "패키지컷"
          ? "신뢰 정보 / 패키징 안내"
          : usage === "성분컷"
            ? "핵심 특징 / 성분 포인트"
            : "상세 베네핏 또는 사용 장면";

    return {
      imageNumber: `이미지 ${index + 1}`,
      imageUsage: usage,
      recommendedSection: section,
      mainCopy:
        usage === "제품컷"
          ? `${productName}, ${targetMarket} 시장용 메인 비주얼`
          : `${targetCustomer}에게 바로 읽히는 핵심 포인트 강조`,
      subCopy:
        usage === "패키지컷"
          ? "패키지 정보와 신뢰 요소를 함께 보이게 배치하면 바이어 검토 속도가 빨라집니다."
          : "짧은 문구와 충분한 여백을 남겨 현지 언어 적용 시 가독성을 확보합니다.",
      cta: "문의 / 샘플 요청 / 상세 확인",
      textPlacement:
        usage === "제품컷" ? "좌상단 또는 상단 여백" : "이미지를 가리지 않는 상단 또는 하단 바",
      designTone: profile.bannerToneKo,
      localizedLanguageMode:
        "이미지 안 기존 한글은 참고용으로만 보고, 실제 현지 언어 카피는 새 레이어로 짧게 재배치",
      prompt: `${productName} ${usage} banner for ${targetMarket}, premium mobile ecommerce layout, clear product first, commercial lighting, short headline space, clean composition, no Korean text`,
    };
  });
}

function buildBannerPlans(
  productName: string,
  targetMarket: string,
  targetCustomer: string,
  uspLines: string[],
  track: CategoryTrack,
  cta: string
): ExportBannerPlan[] {
  const profile = getCategoryTemplateProfile(track);

  return profile.bannerBlueprintsKo.map((banner, index) => ({
    sectionTitle: banner.sectionTitle,
    mainCopy:
      index === 0
        ? uspLines[0] || banner.mainCopy.replace("핵심 가치", `${productName} 핵심 가치`)
        : index === 1
          ? uspLines[1] || banner.mainCopy
          : banner.mainCopy.replace("공급 대응력", `${targetMarket} 바이어용 공급 대응력`),
    subCopy:
      index === 0
        ? `${targetCustomer}가 첫 화면에서 바로 이해할 수 있도록 ${banner.subCopy}`
        : banner.subCopy,
    cta: index === 2 ? "유통/수출 문의" : cta,
    imageDirection: banner.imageDirection,
  }));
}

function buildExportDetailPlan(
  input: ProjectInputState,
  extracts: LinkExtract[],
  settings: KexportSettings | undefined,
  context: LocalizedContext
): ExportDetailPlan {
  const brief = normalizeProjectBrief(input.brief, settings);
  const trust = normalizeProjectTrustInfo(input.trust);
  const productExtracts = getExtractsByRole(extracts, input, "product");
  const competitorExtracts = getExtractsByRole(extracts, input, "competitor");
  const primary = productExtracts[0] || extracts[0];
  const productName = firstNonEmpty(
    brief.productName,
    cleanTitle(primary?.title || ""),
    `${context.brandName} ${context.subcategory}`
  );
  const category = firstNonEmpty(brief.productCategory, context.subcategory, context.category);
  const targetMarket = firstNonEmpty(brief.targetMarket, context.market);
  const targetCustomer = firstNonEmpty(
    brief.targetCustomer,
    `${targetMarket} 현지 소비자 및 수입 바이어`
  );
  const contentFormat = firstNonEmpty(
    brief.contentFormat,
    "수출용 상세페이지 + 바이어 제안용 카피"
  );
  const desiredLanguage = firstNonEmpty(brief.desiredLanguage, context.language);
  const specLines = splitInputLines(brief.keySpecs);
  const uspLines = splitInputLines(brief.usp);
  const requiredTrustElements = splitInputLines(brief.requiredTrustElements);
  const sourceSignal = [
    productName,
    category,
    summarizeSourceText(primary, ""),
    ...specLines,
    ...uspLines,
    ...input.files.map((file) => file.name),
  ]
    .filter(Boolean)
    .join(" ");
  const track = detectProductTrack(sourceSignal);
  const profile = getCategoryTemplateProfile(track);
  const productSummary = summarizeSourceText(
    primary,
    `${productName}의 핵심 강점을 한눈에 전달하는 수출용 제품 소개`
  );
  const competitorHosts = competitorExtracts.map((item) => item.host).filter(Boolean);
  const pageStructureSections = profile.pageStructureSectionsKo;
  const trustInfoLines = buildTrustInfoLines(trust, requiredTrustElements);
  const cta = context.cta;

  const functionalValues =
    specLines.length > 0
      ? specLines.map((line) => `${line}을 첫 화면과 핵심 베네핏 구역에서 바로 읽히게 정리합니다.`)
      : profile.functionalFallbackKo;

  const emotionalValues = profile.emotionalFallbackKo;

  const marketDifferentiators =
    uspLines.length > 0
      ? uspLines.map((line) => `${line}을 경쟁사 대비 차별 포인트로 전환합니다.`)
      : profile.differentiatorFallbackKo;

  const exportCompetitiveness = profile.exportFallbackKo.map((line) => {
    if (/MOQ/.test(line) && trust.moq) {
      return `MOQ ${trust.moq} 기준을 수출 경쟁력 포인트에서 명확히 제시합니다.`;
    }
    if (/납기/.test(line) && trust.leadTime) {
      return `납기 ${trust.leadTime} 정보는 공급 대응력의 핵심 포인트로 함께 반영합니다.`;
    }
    if (/OEM\/ODM/.test(line) && trust.oemOdm) {
      return `OEM/ODM 대응 범위(${trust.oemOdm})를 별도 거래 포인트로 직접 노출합니다.`;
    }
    return line;
  });

  const buyerSalesPoints = [
    `${productName}은 ${targetMarket} 시장에서 ${safeRawValue(
      brief.targetCustomer,
      "현지 소비자와 유통 바이어"
    )}를 동시에 설득할 수 있도록 제품 메시지와 공급 정보를 분리해 제시합니다.`,
    ...profile.buyerFallbackKo,
    trustInfoLines[0] || `${profile.proofFocusKo}를 바이어 검토 흐름에서 바로 찾을 수 있게 배치합니다.`,
    competitorHosts.length > 0
      ? `${competitorHosts.join(", ")} 등 경쟁 페이지보다 거래 판단 정보가 더 빠르게 읽히도록 증빙/공급 대응 항목을 전면 배치합니다.`
      : `${profile.buyerFocusKo}가 바로 읽히도록 거래 판단 정보를 전면 배치합니다.`,
  ].slice(0, 4);

  const consumerCopy = [
    `${productName}은 ${targetCustomer}에게 가장 먼저 읽혀야 할 한 가지 약속을 중심으로 상세페이지를 전개합니다.`,
    `${productSummary} 이 메시지를 모바일 기준으로 짧고 강한 문장으로 나누어, 첫 화면에서 이해되고 아래로 스크롤할수록 신뢰가 쌓이게 설계합니다.`,
    ...profile.consumerFallbackKo,
    (uspLines[0] || specLines[0])
      ? `${uspLines[0] || specLines[0]} 이 포인트를 메인 카피로 세우고, 나머지 장점은 보조 카피와 이미지 캡션으로 분산합니다.`
      : `${profile.consumerFocusKo}를 중심으로 카피 흐름을 설계합니다.`,
  ].slice(0, 4);

  const metaDescription = `${productName} for ${targetMarket}. ${safeRawValue(
    uspLines[0],
    "Buyer-ready Korean product page with clear benefits, trust information, and export inquiry cues."
  )}`.slice(0, 155);

  const competitorAnalysis =
    competitorExtracts.length > 0
      ? [
          `${competitorHosts.join(", ")} 경쟁 페이지는 제품 정체성과 핵심 효능을 먼저 보여주지만, 바이어 검토용 신뢰 정보는 상대적으로 뒤로 밀리는 경향이 있습니다.`,
          "수출용 상세페이지에서는 감성 카피만큼 원산지, 인증, MOQ, 납기 같은 판단 정보를 앞단에 보이게 두는 구성이 더 설득력 있습니다.",
          `이번 구조는 ${targetMarket} 시장의 소비자용 문구와 바이어용 세일즈 포인트를 한 문서 안에서 분리해 읽히도록 설계합니다.`,
        ]
      : [
          `${targetMarket} 시장 기준으로는 첫 화면에서 제품 약속을 짧게 보여주고, 아래에서 신뢰 정보와 거래 조건을 빠르게 확인할 수 있는 구성이 유리합니다.`,
          "경쟁사 URL이 충분하지 않은 상태이므로, 자사 강점과 시장 적합성 중심의 벤치마킹 프레임으로 설계합니다.",
          "향후 경쟁사 링크를 추가하면 헤드라인 표현, 신뢰 정보 밀도, CTA 위치를 더 정교하게 재정렬할 수 있습니다.",
        ];

  const benchmarkingPoints = [
    "첫 화면에서는 제품 정체성보다 고객이 바로 이해할 가치 한 줄을 먼저 보여줍니다.",
    "바이어용 메시지와 소비자용 메시지를 같은 문단에 섞지 않고, 섹션을 분리해 각각의 판단 흐름을 살립니다.",
    "원산지, 제조국, 인증, MOQ, 납기, OEM/ODM, 패키징, 수출 이력은 별도 신뢰 정보 섹션으로 모읍니다.",
    `${profile.nameKo} 기준으로 페이지 구조와 배너 톤을 분리 적용합니다.`,
    `${getImageModeLabel(brief.imageTaskMode)} 기준으로 이미지 활용 방식을 분리 설계합니다.`,
  ];

  const bannerPlans = buildBannerPlans(
    productName,
    targetMarket,
    targetCustomer,
    uspLines,
    track,
    cta
  );

  const imageDirections = bannerPlans.map(
    (plan) => `${plan.sectionTitle}: ${plan.imageDirection}`
  );
  const uploadedImagePlans = buildUploadedImagePlans(
    input,
    productName,
    targetMarket,
    targetCustomer,
    track
  );
  const imagePrompts = bannerPlans.flatMap((plan, index) => [
    `${plan.sectionTitle} 클린 비주얼 버전: ${productName} for ${targetMarket}, premium commercial banner, section ${index + 1}, mobile-first ratio 4:5 or 9:16, product-first composition, clean premium lighting, no embedded text, export-ready ecommerce mood`,
    `${plan.sectionTitle} 텍스트 포함 참고 버전: ${productName} for ${targetMarket}, premium commercial banner with short headline area, editable text-safe layout, clear product first, no Korean text, localized copy added as separate layer`,
  ]);

  return {
    track,
    templateName: profile.nameKo,
    productName,
    category,
    targetMarket,
    targetCustomer,
    contentFormat,
    desiredLanguage,
    keySpecLines: specLines,
    uspLines,
    productHeadline:
      uspLines[0] || `${targetMarket} 시장이 바로 이해할 ${productName}의 핵심 가치`,
    productLead:
      specLines[0] ||
      `${targetCustomer}와 바이어가 한눈에 이해할 수 있도록 가치, 신뢰, 거래 대응력을 한 흐름으로 정리했습니다.`,
    competitorAnalysis,
    benchmarkingPoints,
    pageStructureReason:
      profile.pageStructureReasonKo,
    pageStructureSections,
    functionalValues,
    emotionalValues,
    marketDifferentiators,
    exportCompetitiveness,
    buyerSalesPoints,
    consumerCopy,
    metaDescription,
    bannerPlans,
    imageDirections,
    uploadedImagePlans,
    imagePrompts,
    trustInfoLines,
    htmlStructure: [
      "<section class='hero'>H1 + lead + CTA</section>",
      "<section class='analysis'>시장/경쟁 분석 및 벤치마킹 포인트</section>",
      "<section class='value-grid'>기능적 가치 / 감성적 가치 / 차별성 / 수출 경쟁력</section>",
      "<section class='buyer-sales'>바이어용 세일즈 포인트</section>",
      "<section class='consumer-copy'>소비자용 상세페이지 카피</section>",
      "<section class='banner-guide'>섹션별 배너 문구 및 이미지 지시문</section>",
      "<section class='trust-info'>원산지, 인증, MOQ, 납기, OEM/ODM, 패키징, 수출 이력</section>",
    ],
    cta,
  };
}

function formatRichText(value: string) {
  return escapeHtml(value).replace(/\n/g, "<br />");
}

function normalizeOverlayCopy(value: string | undefined) {
  return (value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildImageCopyCards(
  sections: MarketingPageSection[] | undefined,
  fallbackCta: string
) {
  const source = sections?.length
    ? sections
    : [
        {
          id: "visual",
          title: "Product visual",
          headline: "제품의 핵심 가치를 한눈에 보여주세요",
          subheadline: "이미지 위에서 바로 수정 가능한 카피로 배치됩니다.",
          cta: fallbackCta,
        },
      ];

  return source.map((section) => ({
    id: section.id,
    title: section.title,
    headline: normalizeOverlayCopy(section.headline || section.title),
    subheadline: normalizeOverlayCopy(
      section.subheadline || section.bullets?.slice(0, 2).join("\n")
    ),
    cta: normalizeOverlayCopy(section.cta || fallbackCta),
  }));
}

function renderGeneratedImageCards(
  imageUrls: string[],
  sections: MarketingPageSection[] | undefined,
  options: {
    altPrefix: string;
    brandColor: string;
    fallbackCta: string;
    localized?: boolean;
  }
) {
  if (imageUrls.length === 0) return "";

  const cards = buildImageCopyCards(sections, options.fallbackCta);

  return imageUrls
    .map((src, index) => {
      const card = cards[index % cards.length];
      const safeSrc = escapeHtml(src);
      const alignRight = index % 2 === 1;
      const mainLeft = alignRight ? 48 : 7;
      const subLeft = alignRight ? 48 : 8;
      const ctaLeft = alignRight ? 48 : 8;
      const mainTop = index % 3 === 2 ? 12 : 8;
      const textColor = "#111827";
      const panelBg = options.localized
        ? "rgba(255,255,255,0.76)"
        : "rgba(255,255,255,0.70)";
      const subBg = "rgba(255,255,255,0.58)";
      const ctaBg = options.brandColor || "#6d5dfc";
      const mainFont = index === 0 ? 34 : 28;
      const safeCardId = `${card.id || "copy"}-${index}`;

      const overlays = [
        {
          id: `${safeCardId}-headline`,
          label: "Headline copy",
          text: card.headline,
          x: mainLeft,
          y: mainTop,
          width: alignRight ? 44 : 52,
          fontSize: mainFont,
          color: textColor,
          background: panelBg,
          padding: "18px 20px",
          radius: 22,
          weight: 800,
        },
        card.subheadline
          ? {
              id: `${safeCardId}-sub`,
              label: "Support copy",
              text: card.subheadline,
              x: subLeft,
              y: 56,
              width: alignRight ? 42 : 48,
              fontSize: 17,
              color: textColor,
              background: subBg,
              padding: "12px 16px",
              radius: 16,
              weight: 600,
            }
          : null,
        card.cta
          ? {
              id: `${safeCardId}-cta`,
              label: "CTA copy",
              text: card.cta,
              x: ctaLeft,
              y: 78,
              width: 26,
              fontSize: 16,
              color: "#ffffff",
              background: ctaBg,
              padding: "10px 16px",
              radius: 999,
              weight: 800,
            }
          : null,
      ].filter(Boolean) as Array<{
        id: string;
        label: string;
        text: string;
        x: number;
        y: number;
        width: number;
        fontSize: number;
        color: string;
        background: string;
        padding: string;
        radius: number;
        weight: number;
      }>;

      const overlayHtml = overlays
        .map((overlay) => {
          const style = [
            "position:absolute",
            `left:${overlay.x}%`,
            `top:${overlay.y}%`,
            `width:${overlay.width}%`,
            `font-size:${overlay.fontSize}px`,
            `color:${overlay.color}`,
            `background:${overlay.background}`,
            `padding:${overlay.padding}`,
            `border-radius:${overlay.radius}px`,
            "line-height:1.24",
            `font-weight:${overlay.weight}`,
            "white-space:pre-wrap",
            "box-sizing:border-box",
            "box-shadow:0 16px 40px rgba(15,23,42,0.16)",
            "backdrop-filter:blur(10px)",
            "z-index:3",
          ].join(";");

          return `<div class="kexport-image-overlay" data-kexport-overlay="${escapeHtml(
            overlay.id
          )}" data-kexport-overlay-label="${escapeHtml(overlay.label)}" style="${style}">${formatRichText(
            overlay.text
          )}</div>`;
        })
        .join("");

      return `
        <figure class="kexport-block kexport-block-image localized-visual-card" data-layout-block="generated-image-${index}" style="margin:0 auto 28px;width:100%;max-width:860px;overflow:hidden;border-radius:22px;background:#fff;box-shadow:0 18px 42px rgba(15,23,42,.10);">
          <div class="kexport-image-stage" style="position:relative;width:100%;background:#fff;overflow:hidden;">
            <img src="${safeSrc}" alt="${escapeHtml(
              `${options.altPrefix} ${index + 1}`
            )}" style="width:100%;height:auto;display:block;object-fit:contain;background:#fff;" />
            ${overlayHtml}
          </div>
        </figure>`;
    })
    .join("");
}

function renderMarketingHero(
  section: MarketingPageSection,
  eyebrow: string,
  buttonLabel: string,
  brandColor: string,
  heroImageHtml = ""
) {
  const bullets = section.bullets?.length
    ? `<ul>${listItems(section.bullets)}</ul>`
    : "";
  const textContent = `
    <p class="eyebrow">${escapeHtml(eyebrow)}</p>
    <h1>${formatRichText(section.headline)}</h1>
    ${section.subheadline ? `<p class="lead">${formatRichText(section.subheadline)}</p>` : ""}
    ${bullets}
    <a class="cta" href="#contact" style="background:${brandColor}">${escapeHtml(
      section.cta || buttonLabel
    )}</a>`;

  if (heroImageHtml) {
    const imageAlreadyHasCopy = /data-kexport-overlay=/.test(heroImageHtml);

    return `
  <section class="hero" style="border-color:${brandColor}">
    <div class="hero-stage" style="position:relative;overflow:hidden;border-radius:24px;min-height:520px;background:linear-gradient(135deg,#eef2ff 0%,#ffffff 56%,#eef7ff 100%);box-shadow:0 24px 54px rgba(15,23,42,0.10);">
      <div class="hero-media" style="min-height:520px;display:flex;align-items:stretch;justify-content:center;">${heroImageHtml}</div>
      ${
        imageAlreadyHasCopy
          ? ""
          : `<div class="hero-overlay" style="position:absolute;left:28px;top:28px;bottom:28px;display:flex;align-items:flex-start;max-width:min(460px,calc(100% - 56px));">
        <div class="hero-panel" style="display:flex;flex-direction:column;gap:16px;width:100%;padding:24px 24px 22px;border-radius:24px;background:rgba(255,255,255,0.82);backdrop-filter:blur(14px);box-shadow:0 18px 44px rgba(15,23,42,0.14);">
          ${textContent}
        </div>
      </div>`
      }
    </div>
  </section>`;
  }

  return `
  <section class="hero" style="border-color:${brandColor}">
    ${textContent}
  </section>`;
}

function renderMarketingSection(section: MarketingPageSection) {
  const body = [
    section.subheadline ? `<p>${formatRichText(section.subheadline)}</p>` : "",
    section.bullets?.length ? `<ul>${listItems(section.bullets)}</ul>` : "",
    section.cta ? `<p><strong>${escapeHtml(section.cta)}</strong></p>` : "",
  ]
    .filter(Boolean)
    .join("");

  return `
  <section class="market-card" data-kexport-publish-section="${escapeHtml(section.id)}">
    <h2>${escapeHtml(section.title)}</h2>
    <h3>${formatRichText(section.headline)}</h3>
    ${body}
  </section>`;
}

function renderVisualSection(title: string, imageHtml: string) {
  if (!imageHtml) return "";

  return `
  <section data-kexport-publish-section="visuals">
    <h2>${escapeHtml(title)}</h2>
    ${imageHtml}
  </section>`;
}

function renderMarketingArticle(
  projectId: string,
  version: string,
  locale: string,
  metaDescription: string,
  eyebrow: string,
  brandColor: string,
  buttonLabel: string,
  sections: MarketingPageSection[],
  visualTitle: string,
  imageHtml = "",
  articleClass = "kexport-page",
  draftMode = false
) {
  const [hero, ...rest] = sections;
  const firstFigureMatch = imageHtml.match(/<figure[\s\S]*?<\/figure>/i);
  const heroImageHtml = firstFigureMatch?.[0] || "";
  const remainingImageHtml = heroImageHtml ? imageHtml.replace(heroImageHtml, "").trim() : imageHtml;
  const insertAfter = rest.length > 4 ? 4 : Math.max(rest.length - 2, 1);
  const content = rest
    .map((section, index) =>
      `${renderMarketingSection(section)}${
        remainingImageHtml && index === insertAfter
          ? renderVisualSection(visualTitle, remainingImageHtml)
          : ""
      }`
    )
    .join("");
  const trailingVisual =
    remainingImageHtml && !content.includes('data-kexport-publish-section="visuals"')
      ? renderVisualSection(visualTitle, remainingImageHtml)
      : "";

  return `
<article class="${escapeHtml(articleClass)}" ${
    draftMode
      ? `data-kexport-draft-locale="${escapeHtml(locale)}" data-kexport-draft-version="${escapeHtml(
          version
        )}"`
      : `data-kexport-locale="${escapeHtml(locale)}" data-kexport-version="${escapeHtml(
          version
        )}"`
  } data-kexport-project-id="${escapeHtml(projectId)}" data-kexport-meta-description="${escapeHtml(
    metaDescription
  )}">
  ${renderMarketingHero(hero, eyebrow, buttonLabel, brandColor, heroImageHtml)}
  ${content}
  ${trailingVisual}
</article>`;
}

function buildMarketingSignalText(plan: ExportDetailPlan) {
  return [plan.productName, plan.category, ...plan.keySpecLines, ...plan.uspLines]
    .join(" ")
    .toLowerCase();
}

function findFeatureLine(lines: string[], pattern: RegExp) {
  return lines.find((line) => pattern.test(line))?.trim() || "";
}

function buildMarketingSignals(plan: ExportDetailPlan) {
  const signal = buildMarketingSignalText(plan);
  const lines = [...plan.uspLines, ...plan.keySpecLines];
  const ingredientLine = findFeatureLine(
    lines,
    /파파인|papain|효소|enzyme|시카|cica|콜라겐|collagen|히알루론|hyaluronic/i
  );
  const balanceLine = findFeatureLine(
    lines,
    /약산성|low ph|ph|저자극|순한|민감|밸런스/i
  );
  const textureLine = findFeatureLine(
    lines,
    /파우더|powder|거품|foam|워시|wash|클렌징|cleanser|세안/i
  );

  return {
    signal,
    isCleanser:
      /cleanser|cleansing|powder wash|foam wash|face wash|클렌징|세안|워시/.test(
        signal
      ),
    isPowder: /powder|파우더/.test(signal),
    hasLowPh: /약산성|low ph|ph/.test(signal),
    isDaily: /daily|데일리|매일|아침|저녁/.test(signal),
    ingredientKo: /파파인|papain/.test(signal)
      ? "파파인 효소"
      : /효소|enzyme/.test(signal)
        ? "효소 케어"
        : ingredientLine || "",
    balanceKo: /약산성|low ph|ph/.test(signal)
      ? "약산성 밸런스"
      : /저자극|민감|순한/.test(signal)
        ? "부담 적은 사용감"
        : balanceLine || "",
    textureKo: /파우더|powder/.test(signal)
      ? "파우더 워시"
      : /거품|foam/.test(signal)
        ? "부드러운 거품"
        : textureLine || "",
  };
}

function buildKoreanBadgeLines(plan: ExportDetailPlan) {
  const signals = buildMarketingSignals(plan);
  const badges = [
    signals.ingredientKo,
    signals.balanceKo,
    signals.textureKo,
    signals.isDaily ? "데일리 루틴" : "",
  ].filter(Boolean);

  return uniqueLines(badges).slice(0, 4);
}

function buildLocalizedBadgeLines(plan: ExportDetailPlan, context: LocalizedContext) {
  const signals = buildMarketingSignals(plan);

  if (context.locale === "ja-JP") {
    return uniqueLines(
      [
        signals.ingredientKo === "파파인 효소"
          ? "パパイン酵素"
          : /효소/.test(signals.ingredientKo)
            ? "酵素ケア"
            : "",
        signals.hasLowPh ? "弱酸性バランス" : "",
        signals.isPowder ? "パウダーウォッシュ" : signals.isCleanser ? "洗顔ルーティン" : "",
        signals.isDaily ? "デイリーケア" : "",
      ].filter(Boolean)
    ).slice(0, 4);
  }

  if (context.locale === "ms-MY") {
    return uniqueLines(
      [
        signals.ingredientKo === "파파인 효소"
          ? "enzim papain"
          : /효소/.test(signals.ingredientKo)
            ? "penjagaan enzim"
            : "",
        signals.hasLowPh ? "pH rendah seimbang" : "",
        signals.isPowder ? "powder wash" : signals.isCleanser ? "rutin cucian wajah" : "",
        signals.isDaily ? "rutin harian" : "",
      ].filter(Boolean)
    ).slice(0, 4);
  }

  return uniqueLines(
    [
      signals.ingredientKo === "파파인 효소"
        ? "papain enzyme"
        : /효소/.test(signals.ingredientKo)
          ? "enzyme care"
          : "",
      signals.hasLowPh ? "low pH balance" : "",
      signals.isPowder ? "powder wash" : signals.isCleanser ? "cleansing routine" : "",
      signals.isDaily ? "daily routine" : "",
    ].filter(Boolean)
  ).slice(0, 4);
}

function buildKoreanFaqSection(plan: ExportDetailPlan): MarketingPageSection {
  const cleanser = buildMarketingSignals(plan).isCleanser;

  return {
    id: "faq",
    title: "FAQ 배너",
    headline: "궁금한 점, 미리 정리했어요",
    bullets: cleanser
      ? [
          "매일 사용해도 되나요?",
          "어떤 사용감인가요?",
          "어떤 분께 잘 맞나요?",
        ]
      : [
          "가장 먼저 체감되는 장점은 무엇인가요?",
          "어떤 상황에서 잘 맞나요?",
          "구매 전 꼭 확인할 정보는 무엇인가요?",
        ],
  };
}

function buildLocalizedFaqSection(
  plan: ExportDetailPlan,
  context: LocalizedContext
): MarketingPageSection {
  const cleanser = buildMarketingSignals(plan).isCleanser;

  if (context.locale === "ja-JP") {
    return {
      id: "faq",
      title: "FAQ",
      headline: "気になるポイントを先にまとめました",
      bullets: cleanser
        ? [
            "毎日使いやすいタイプですか。",
            "どんな洗い上がりですか。",
            "どんな方に向いていますか。",
          ]
        : [
            "最初に伝わる魅力は何ですか。",
            "どんなシーンに合いますか。",
            "導入前に確認したい情報は何ですか。",
          ],
    };
  }

  if (context.locale === "ms-MY") {
    return {
      id: "faq",
      title: "FAQ",
      headline: "Perkara yang biasanya ditanya, kami susun lebih awal",
      bullets: cleanser
        ? [
            "Sesuai digunakan setiap hari?",
            "Bagaimana rasa selepas mencuci?",
            "Siapa yang paling sesuai menggunakannya?",
          ]
        : [
            "Apakah kelebihan yang paling cepat difahami?",
            "Sesuai untuk situasi bagaimana?",
            "Maklumat apa yang perlu disemak sebelum membeli?",
          ],
    };
  }

  return {
    id: "faq",
    title: "FAQ",
    headline: "A few likely questions, answered upfront",
    bullets: cleanser
      ? [
          "Is it suitable for daily use?",
          "What kind of finish does it leave?",
          "Who is it best suited for?",
        ]
      : [
          "What is the first value buyers notice?",
          "Which use cases fit best?",
          "What should be checked before ordering?",
        ],
  };
}

function buildLocalizedTrustSection(
  input: ProjectInputState,
  context: LocalizedContext
): MarketingPageSection | null {
  const trust = normalizeProjectTrustInfo(input.trust);
  const entries = [
    trust.origin
      ? `${
          context.locale === "ja-JP"
            ? "原産地"
            : context.locale === "ms-MY"
              ? "Asal produk"
              : "Origin"
        }: ${trust.origin}`
      : "",
    trust.manufactureCountry
      ? `${
          context.locale === "ja-JP"
            ? "製造国"
            : context.locale === "ms-MY"
              ? "Negara pembuatan"
              : "Manufacturing country"
        }: ${trust.manufactureCountry}`
      : "",
    trust.certifications
      ? `${
          context.locale === "ja-JP"
            ? "認証"
            : context.locale === "ms-MY"
              ? "Pensijilan"
              : "Certifications"
        }: ${trust.certifications}`
      : "",
    trust.testReports
      ? `${
          context.locale === "ja-JP"
            ? "試験資料"
            : context.locale === "ms-MY"
              ? "Laporan ujian"
              : "Test reports"
        }: ${trust.testReports}`
      : "",
    trust.moq ? `MOQ: ${trust.moq}` : "",
    trust.leadTime
      ? `${
          context.locale === "ja-JP"
            ? "納期"
            : context.locale === "ms-MY"
              ? "Masa penghantaran"
              : "Lead time"
        }: ${trust.leadTime}`
      : "",
    trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "",
    trust.packaging
      ? `${
          context.locale === "ja-JP"
            ? "パッケージ"
            : context.locale === "ms-MY"
              ? "Pembungkusan"
              : "Packaging"
        }: ${trust.packaging}`
      : "",
    trust.exportHistory
      ? `${
          context.locale === "ja-JP"
            ? "輸出実績"
            : context.locale === "ms-MY"
              ? "Rekod eksport"
              : "Export history"
        }: ${trust.exportHistory}`
      : "",
  ].filter(Boolean);

  if (entries.length === 0) return null;

  return {
    id: "trust",
    title:
      context.locale === "ja-JP"
        ? "確認情報"
        : context.locale === "ms-MY"
          ? "Maklumat semakan"
          : "Check before inquiry",
    headline:
      context.locale === "ja-JP"
        ? "商談前に必要な確認情報を、同じ画面でまとめます。"
        : context.locale === "ms-MY"
          ? "Maklumat penting sebelum pertanyaan dihimpunkan dalam satu blok."
          : "Key proof and trade details are kept in one compact block before inquiry.",
    bullets: entries,
  };
}

function buildKoreanTrustBullets(input: ProjectInputState) {
  const trust = normalizeProjectTrustInfo(input.trust);

  return [
    trust.origin ? `원산지: ${trust.origin}` : "",
    trust.manufactureCountry ? `제조국: ${trust.manufactureCountry}` : "",
    trust.certifications ? `인증: ${trust.certifications}` : "",
    trust.testReports ? `시험 성적/검증 자료: ${trust.testReports}` : "",
    trust.patents ? `특허: ${trust.patents}` : "",
    trust.moq ? `MOQ: ${trust.moq}` : "",
    trust.leadTime ? `납기: ${trust.leadTime}` : "",
    trust.oemOdm ? `OEM/ODM: ${trust.oemOdm}` : "",
    trust.packaging ? `패키징: ${trust.packaging}` : "",
    trust.exportHistory ? `수출 이력: ${trust.exportHistory}` : "",
  ].filter(Boolean);
}

function buildKoreanMarketingSections(
  plan: ExportDetailPlan,
  input: ProjectInputState
): MarketingPageSection[] {
  const badges = buildKoreanBadgeLines(plan);
  const signals = buildMarketingSignals(plan);
  const trustBullets = buildKoreanTrustBullets(input).slice(0, 5);

  if (plan.track === "cosmetics" && signals.isCleanser) {
    const heroSub = [
      signals.ingredientKo ? `${signals.ingredientKo}의 산뜻함` : "산뜻한 세정감",
      signals.hasLowPh ? "약산성의 편안함" : "부담 적은 마무리감",
      signals.isPowder ? "을 담은 파우더 워시" : `을 담은 ${plan.productName}`,
    ].join("과 ").replace("과 을", "을");

    const sections: MarketingPageSection[] = [
      {
        id: "hero",
        title: "히어로 배너",
        headline: "세안 하나 바꿨을 뿐인데,\n피부 컨디션이 달라 보이기 시작합니다",
        subheadline: heroSub,
        bullets: badges,
        cta: "지금 만나보기",
      },
      {
        id: "problem",
        title: "문제 공감 배너",
        headline: "이런 날, 한 번쯤 있었죠?",
        subheadline:
          "세안은 했는데 개운하지 않고\n피부는 푸석해 보이고\n메이크업은 자꾸 들뜨는 날",
      },
      {
        id: "solution",
        title: "솔루션 제안 배너",
        headline: "과한 세정보다,\n잘 씻기는 밸런스",
        subheadline:
          "각질과 노폐물은 산뜻하게\n세안 후 사용감은 편안하게",
        bullets: badges,
      },
      {
        id: "texture",
        title: "제형 변화 배너",
        headline: signals.isPowder
          ? "파우더가 거품이 되는 순간\n세안 루틴이 달라집니다"
          : "텍스처가 달라지는 순간\n루틴의 만족감이 달라집니다",
        subheadline:
          "보송한 파우더가\n부드러운 거품으로 변하는 특별한 사용감",
      },
      {
        id: "feature-1",
        title: "핵심 특징 1 배너",
        headline: signals.ingredientKo
          ? `${signals.ingredientKo}로\n묵은 각질과 노폐물 케어`
          : "산뜻한 세정감으로\n맑고 깔끔한 첫인상",
        subheadline:
          "세안 단계에서 더 산뜻하게\n피부 결을 정리하는 효소 클렌징",
      },
      {
        id: "feature-2",
        title: "핵심 특징 2 배너",
        headline: signals.hasLowPh
          ? "깨끗함은 남기고\n부담은 덜어낸 약산성 클렌징"
          : "깨끗함은 남기고\n부담은 덜어낸 데일리 클렌징",
        subheadline:
          "매일 쓰는 세안일수록\n편안한 밸런스가 중요하니까",
      },
      {
        id: "feature-3",
        title: "핵심 특징 3 배너",
        headline: "아침에도, 저녁에도\n부담 없이 손이 가는 루틴",
        subheadline:
          "바쁜 아침에도\n하루 끝 저녁에도 잘 맞는 데일리 루틴",
      },
      {
        id: "recommend",
        title: "추천 대상 배너",
        headline: "이런 분께 추천해요",
        bullets: [
          "각질과 노폐물이 신경 쓰이는 분",
          "세안 후 당김이 부담스러운 분",
          "산뜻한 세정감을 선호하는 분",
          "데일리 효소 클렌징을 찾는 분",
        ],
      },
      {
        id: "usage",
        title: "사용 방법 배너",
        headline: "사용법은 간단하게\n만족감은 충분하게",
        bullets: [
          "파우더를 덜고 → 물을 더하고 → 거품 내고 → 부드럽게 세안",
          "TIP: 피부가 푸석한 날, 조금 더 산뜻한 세안이 필요할 때 잘 어울립니다.",
        ],
      },
      {
        id: "emotion",
        title: "감성 마무리 배너",
        headline: "좋은 클렌저는\n결국 매일 손이 가는 제품입니다",
        subheadline:
          "산뜻한 세정감과 부담 없는 마무리감을 담아\n매일의 세안을 더 가볍게",
      },
      buildKoreanFaqSection(plan),
      {
        id: "cta",
        title: "최종 CTA 배너",
        headline: "오늘의 세안,\n그냥 지나치지 마세요",
        subheadline: "피부를 정리하는 가장 가벼운 시작",
        bullets: ["#효소클렌징 #파우더워시 #약산성클렌저 #데일리클렌저"],
        cta: "지금 만나보기",
      },
    ];

    if (trustBullets.length > 0) {
      sections.splice(sections.length - 2, 0, {
        id: "buyer",
        title: "바이어 확인 정보",
        headline: "도입 전 꼭 필요한 정보를\n한눈에 확인하세요",
        bullets: trustBullets,
      });
    }

    return sections;
  }

  if (plan.track === "food") {
    const sections: MarketingPageSection[] = [
      {
        id: "hero",
        title: "히어로 배너",
        headline: "첫 입의 인상으로,\n다시 찾고 싶은 제품이 됩니다",
        subheadline: plan.uspLines[0] || "맛과 원산지 신뢰가 함께 읽히는 수출용 식품 카피 구조",
        bullets: ["맛의 인상", "원산지 신뢰", "유통 대응"],
        cta: "샘플 문의하기",
      },
      {
        id: "appeal",
        title: "맛 포인트 배너",
        headline: "맛은 직관적으로,\n메시지는 짧고 선명하게",
        subheadline: "모바일 첫 화면에서 제품 정체성과 식탁 활용 장면이 함께 읽히도록 구성합니다",
      },
      {
        id: "use-scene",
        title: "활용 장면 배너",
        headline: "가정용부터 선물용까지,\n상황이 바로 떠오르게",
        bullets: plan.consumerCopy.slice(0, 3),
      },
      {
        id: "origin",
        title: "원산지·신뢰 배너",
        headline: "맛의 매력은 살리고,\n확인 정보는 더 빠르게",
      },
      buildKoreanFaqSection(plan),
      {
        id: "cta",
        title: "최종 CTA 배너",
        headline: "다음 유통 제안,\n이 제품부터 검토해보세요",
        subheadline: "샘플, 패키지, MOQ, 납기 정보까지 한 흐름으로 이어갑니다",
        cta: "유통 문의하기",
      },
    ];

    if (trustBullets.length > 0) {
      sections[3].bullets = trustBullets;
    } else {
      sections.splice(3, 1);
    }

    return sections;
  }

  if (plan.track === "daily-essentials") {
    const sections: MarketingPageSection[] = [
      {
        id: "hero",
        title: "히어로 배너",
        headline: "매일 쓰는 제품일수록,\n더 편하고 더 믿기 쉬워야 합니다",
        subheadline: plan.uspLines[0] || "생활 동선 안에서 바로 이해되는 편의성과 반복 구매 이유를 먼저 보여줍니다",
        bullets: ["생활 편의", "위생감", "반복 구매"],
        cta: "도입 문의하기",
      },
      {
        id: "problem",
        title: "문제 공감 배너",
        headline: "사소하지만 자주 겪는 불편,\n이 제품이 먼저 줄여줍니다",
        subheadline: "생활용품은 기능보다도 사용 맥락이 빨리 떠오를수록 설득력이 높아집니다",
      },
      {
        id: "solution",
        title: "해결 제안 배너",
        headline: "복잡하게 설명하지 않고,\n바로 쓰고 싶은 이유부터",
        bullets: plan.functionalValues.slice(0, 3),
      },
      {
        id: "buyer",
        title: "바이어 확인 정보",
        headline: "포장, 납기, 반복 구매성은\n한 블록에서 빠르게 확인합니다",
      },
      buildKoreanFaqSection(plan),
      {
        id: "cta",
        title: "최종 CTA 배너",
        headline: "생활 속 반복 구매 제품,\n다음 제안 후보로 올려보세요",
        cta: "대량 문의하기",
      },
    ];

    if (trustBullets.length > 0) {
      sections[3].bullets = trustBullets;
    } else {
      sections.splice(3, 1);
    }

    return sections;
  }

  if (plan.track === "industrial") {
    const sections: MarketingPageSection[] = [
      {
        id: "hero",
        title: "히어로 배너",
        headline: "적용처와 성능,\n첫 화면에서 바로 이해되게",
        subheadline: plan.uspLines[0] || "기술 검토와 구매 검토가 동시에 움직일 수 있는 산업재 상세 구조",
        bullets: ["적용처", "핵심 성능", "기술 신뢰"],
        cta: "기술 문의하기",
      },
      {
        id: "problem",
        title: "현장 문제 배너",
        headline: "스펙만 많고 맥락이 없으면,\n도입 판단은 늦어집니다",
        subheadline: "현장 적용 장면과 검증 포인트를 함께 보여줘야 기술 검토가 빨라집니다",
      },
      {
        id: "solution",
        title: "솔루션 배너",
        headline: "무엇에 쓰이고,\n어떤 성능을 기대할 수 있는지 명확하게",
        bullets: plan.functionalValues.slice(0, 3),
      },
      {
        id: "buyer",
        title: "바이어 확인 정보",
        headline: "견적 전 필요한 거래 정보도\n같은 흐름에서 확인합니다",
      },
      buildKoreanFaqSection(plan),
      {
        id: "cta",
        title: "최종 CTA 배너",
        headline: "기술 검토 다음 단계,\n샘플과 견적로 이어가세요",
        cta: "샘플·견적 문의",
      },
    ];

    if (trustBullets.length > 0) {
      sections[3].bullets = trustBullets;
    } else {
      sections.splice(3, 1);
    }

    return sections;
  }

  const sections: MarketingPageSection[] = [
    {
      id: "hero",
      title: "히어로 배너",
      headline: plan.productHeadline,
      subheadline: plan.productLead,
      bullets: buildKoreanBadgeLines(plan),
      cta: "자세히 보기",
    },
    {
      id: "value",
      title: "핵심 가치 배너",
      headline: "첫 화면에서 바로 기억되는 한 가지 제품 약속",
      bullets: plan.consumerCopy.slice(0, 3),
    },
    {
      id: "buyer",
      title: "바이어 확인 정보",
      headline: "구매와 문의에 필요한 정보까지 한 화면에서 확인합니다",
    },
    buildKoreanFaqSection(plan),
    {
      id: "cta",
      title: "최종 CTA 배너",
      headline: "다음 문의 전환,\n이 페이지에서 바로 이어갑니다",
      cta: "문의하기",
    },
  ];

  if (trustBullets.length > 0) {
    sections[2].bullets = trustBullets;
  } else {
    sections.splice(2, 1);
  }

  return sections;
}

function buildLocalizedMarketingSections(
  plan: ExportDetailPlan,
  context: LocalizedContext
): MarketingPageSection[] {
  const badges = buildLocalizedBadgeLines(plan, context);
  const signals = buildMarketingSignals(plan);

  if (context.locale === "ja-JP") {
    if (plan.track === "cosmetics" && signals.isCleanser) {
      const heroSub = [
        signals.ingredientKo === "파파인 효소" ? "パパイン酵素のすっきり感" : "すっきりした洗い上がり",
        signals.hasLowPh ? "弱酸性のやさしさ" : "毎日続けやすい心地よさ",
        signals.isPowder ? "をまとめたパウダーウォッシュ" : `をまとめた${plan.productName}`,
      ].join("と");

      return [
        {
          id: "hero",
          title: "ヒーローバナー",
          headline: "洗顔を変えただけで、\n肌印象まで整って見える。",
          subheadline: heroSub,
          bullets: badges,
          cta: "詳しく見る",
        },
        {
          id: "problem",
          title: "共感バナー",
          headline: "こんな日、思い当たることはありませんか。",
          subheadline:
            "洗顔したのにすっきりせず、\n肌は乾いて見え、\nメイクまでなじみにくい日。",
        },
        {
          id: "solution",
          title: "ソリューションバナー",
          headline: "洗いすぎよりも、\nきちんと落とせるバランス。",
          subheadline:
            "古い角質や汚れはすっきりと、\n洗顔後の印象はやさしく整えます。",
          bullets: badges,
        },
        {
          id: "texture",
          title: "テクスチャーバナー",
          headline: signals.isPowder
            ? "パウダーが泡に変わる瞬間、\n洗顔ルーティンの印象が変わります。"
            : "テクスチャーが変わる瞬間、\n毎日の印象がやわらぎます。",
          subheadline:
            "軽い使い始めからやわらかな使用感へ。\n毎日手が伸びる理由を短く伝えます。",
        },
        {
          id: "feature-1",
          title: "特徴 1 バナー",
          headline: signals.ingredientKo === "파파인 효소"
            ? "パパイン酵素で、\n古い角質や汚れをすっきりケア。"
            : "洗顔ステップから、\nすっきりした印象を整えます。",
          subheadline: "毎日の洗顔で、すっきりと整った肌印象へ。",
        },
        {
          id: "feature-2",
          title: "特徴 2 バナー",
          headline: signals.hasLowPh
            ? "洗い上がりの清潔感はそのままに、\n負担感は抑えた弱酸性ケア。"
            : "清潔感はそのままに、\n毎日続けやすい洗顔ルーティンへ。",
          subheadline: "毎日使うものだからこそ、心地よいバランスを前に出します。",
        },
        {
          id: "feature-3",
          title: "特徴 3 バナー",
          headline: "朝にも、夜にも。\n無理なく続くデイリーケア。",
          subheadline: "忙しい朝にも、一日の終わりにもなじむデイリーケア。",
        },
        {
          id: "recommend",
          title: "おすすめ対象",
          headline: "こんな方におすすめです",
          bullets: [
            "古い角質や汚れが気になる方",
            "洗顔後のつっぱり感を避けたい方",
            "すっきりした洗い上がりを好む方",
            "毎日続けやすい酵素洗顔を探している方",
          ],
        },
        {
          id: "usage",
          title: "使用方法バナー",
          headline: "使い方は簡単に。\n満足感はしっかりと。",
          bullets: [
            "パウダーを取り → 水を加え → 泡立てて → やさしく洗顔",
            "TIP: 肌印象を軽く整えたい日に、より使いやすい設計です。",
          ],
        },
        {
          id: "emotion",
          title: "締めくくりバナー",
          headline: "良いクレンザーは、\n結局毎日手が伸びます。",
          subheadline: "すっきり感とやさしい使い心地を両立した、日常に置きやすいパウダーウォッシュ。",
        },
        buildLocalizedFaqSection(plan, context),
        {
          id: "cta",
          title: "最終 CTA",
          headline: "今日の洗顔、\nそのままにしないでください。",
          subheadline: "肌印象を整える、いちばん軽いスタート。",
          cta: "詳しく相談する",
        },
      ];
    }

    return [
      {
        id: "hero",
        title: "ヒーローバナー",
        headline: localizeHeading(plan, context),
        subheadline: localizeLead(plan, context),
        bullets: badges,
        cta: "詳しく見る",
      },
      {
        id: "value",
        title: "価値訴求バナー",
        headline: "第一印象で、選ぶ理由がすぐに伝わる。",
        bullets: localizedConsumerCopy({ brief: inputPlaceholderBrief(), trust: createEmptyProjectTrustInfo(), files: [], links: [] }, plan, context).slice(0, 3),
      },
      buildLocalizedFaqSection(plan, context),
      {
        id: "cta",
        title: "最終 CTA",
        headline: "次の商談導線を、このページからつなげます。",
        cta: "問い合わせる",
      },
    ];
  }

  if (context.locale === "ms-MY") {
    if (plan.track === "cosmetics" && signals.isCleanser) {
      return [
        {
          id: "hero",
          title: "Banner hero",
          headline: "Tukar satu langkah cucian,\npenampilan kulit mula nampak lebih teratur.",
          subheadline:
            "Gabungan rasa segar enzim dan keseimbangan lembut untuk powder wash harian.",
          bullets: badges,
          cta: "Lihat sekarang",
        },
        {
          id: "problem",
          title: "Banner empati",
          headline: "Hari seperti ini, pasti pernah berlaku.",
          subheadline:
            "Sudah mencuci wajah tetapi masih terasa kurang bersih,\nkulit nampak kusam,\ndan mekap pula susah melekat cantik.",
        },
        {
          id: "solution",
          title: "Banner solusi",
          headline: "Bukan cucian yang berlebihan,\ntetapi keseimbangan yang benar-benar membersih.",
          subheadline:
            "Kotoran dan sel kulit lama dibersihkan dengan segar,\nkemudian ditutup dengan rasa yang lebih selesa.",
          bullets: badges,
        },
        {
          id: "feature",
          title: "Banner ciri utama",
          headline: "Ringan digunakan,\nmudah dijadikan rutin pagi dan malam.",
          bullets: [
            "Rasa cucian yang lebih segar",
            "Impresi lembut untuk kegunaan harian",
          "Rutin harian yang nampak lebih kemas dan mudah diyakini",
          ],
        },
        buildLocalizedFaqSection(plan, context),
        {
          id: "cta",
          title: "CTA akhir",
          headline: "Mulakan rutin cucian yang terasa lebih ringan hari ini.",
          cta: "Hubungi sekarang",
        },
      ];
    }

    return [
      {
        id: "hero",
        title: "Banner hero",
        headline: localizeHeading(plan, context),
        subheadline: localizeLead(plan, context),
        bullets: badges,
        cta: context.cta,
      },
      {
        id: "value",
        title: "Banner nilai utama",
        headline: "Satu janji produk yang cepat difahami sejak pandangan pertama.",
        bullets: localizedConsumerCopy({ brief: inputPlaceholderBrief(), trust: createEmptyProjectTrustInfo(), files: [], links: [] }, plan, context).slice(0, 3),
      },
      buildLocalizedFaqSection(plan, context),
      {
        id: "cta",
        title: "CTA akhir",
        headline: "Jadikan halaman ini titik mula untuk pertanyaan seterusnya.",
        cta: context.cta,
      },
    ];
  }

  if (plan.track === "cosmetics" && signals.isCleanser) {
    return [
      {
        id: "hero",
        title: "Hero banner",
        headline: "Change the cleanse,\nand the skin impression starts to look more refined.",
        subheadline:
          "A powder wash shaped around fresh enzyme-led cleansing and a gentler daily balance.",
        bullets: badges,
        cta: "See it now",
      },
      {
        id: "problem",
        title: "Problem empathy banner",
        headline: "You probably know this kind of day.",
        subheadline:
          "You did cleanse,\nbut it still does not feel clear,\nthe skin looks dull,\nand makeup sits less smoothly.",
      },
      {
        id: "solution",
        title: "Solution banner",
        headline: "Not an aggressive cleanse,\njust a better cleansing balance.",
        subheadline:
          "Lift away buildup and surface residue more lightly,\nthen finish with a cleaner, calmer impression.",
        bullets: badges,
      },
      {
        id: "feature",
        title: "Core feature banner",
        headline: "Easy in the morning,\neasy again at the end of the day.",
        bullets: [
          "A fresher cleansing impression",
          "A softer daily-use balance",
          "A daily routine cue that feels clean, premium, and easy to trust",
        ],
      },
      buildLocalizedFaqSection(plan, context),
      {
        id: "cta",
        title: "Final CTA",
        headline: "Do not let today's cleanse pass by unnoticed.",
        subheadline: "A lighter way to start resetting skin impression.",
        cta: "Start now",
      },
    ];
  }

  return [
    {
      id: "hero",
      title: "Hero banner",
      headline: localizeHeading(plan, context),
      subheadline: localizeLead(plan, context),
      bullets: badges,
      cta: context.cta,
    },
    {
      id: "value",
      title: "Core value banner",
      headline: "One clear product promise, visible from the first screen.",
      bullets: localizedConsumerCopy({ brief: inputPlaceholderBrief(), trust: createEmptyProjectTrustInfo(), files: [], links: [] }, plan, context).slice(0, 3),
    },
    buildLocalizedFaqSection(plan, context),
    {
      id: "cta",
      title: "Final CTA",
      headline: "Turn this page into the next inquiry path.",
      cta: context.cta,
    },
  ];
}

function inputPlaceholderBrief(): ProjectBrief {
  return {
    productName: "",
    productCategory: "",
    keySpecs: "",
    usp: "",
    targetMarket: "",
    targetCustomer: "",
    contentFormat: "",
    desiredLanguage: "",
    requiredTrustElements: "",
    imageTaskMode: "copy-only",
  };
}

function inferKoreanDraftBlueprint(
  input: ProjectInputState,
  extracts: LinkExtract[],
  settings: KexportSettings | undefined,
  context: LocalizedContext
): KoreanDraftBlueprint {
  const sourceTitle = cleanTitle(extracts[0]?.title || "");
  const rawProductName =
    sourceTitle && !hasSettingLeak(sourceTitle)
      ? sourceTitle
      : `${context.brandName} ${context.subcategory}`;
  const sourceSignal = [
    rawProductName,
    extracts[0]?.description || "",
    context.category,
    context.subcategory,
    settings?.projectDefaults.categoryName || "",
    ...(settings?.projectDefaults.subcategories || []),
    ...input.files.map((file) => file.name),
  ]
    .join(" ")
    .toLowerCase();

  const isCleanse =
    /cleansing|cleanser|powder wash|foam wash|face wash|wash|클렌징|세안|워시|파우더/.test(
      sourceSignal
    );
  const isBeauty =
    isCleanse ||
    /beauty|skincare|skin care|cosmetic|cosmetics|serum|cream|toner|mask|화장품|스킨|세럼|크림|토너|마스크/.test(
      sourceSignal
    );
  const isFood =
    /kimchi|food|snack|drink|beverage|tea|coffee|sauce|fermented|식품|김치|음료|소스/.test(
      sourceSignal
    );
  const hasCertification =
    /fda|ce|certificate|certification|인증|spec|specification|test|시험|analysis/.test(
      sourceSignal
    );

  if (isCleanse) {
    return {
      productName: rawProductName,
      eyebrow: "매일의 세안을 더 산뜻하게",
      headline: "가볍게 닿고 깔끔하게 마무리되는 데일리 클렌징",
      lead:
        "바쁜 아침과 긴 하루 끝, 부담 없이 사용할 수 있는 한국발 클렌징 케어를 제안합니다. 첫 사용부터 산뜻한 인상과 정돈된 루틴을 떠올리게 하는 방향으로 카피를 구성합니다.",
      benefitMessages: [
        "세안 직후 지나치게 무겁지 않고 산뜻하게 마무리되는 사용감을 강조합니다.",
        "매일 반복되는 클렌징 루틴에 자연스럽게 스며드는 데일리 제품 포지션을 만듭니다.",
        "깨끗하고 단정한 첫인상을 원하는 고객에게 어울리는 제품 이미지로 전개합니다.",
        "상세페이지와 SNS 모두에서 활용하기 좋은 간결한 비주얼 메시지를 구성합니다.",
      ],
      audienceMessages: [
        "세안 후 깔끔한 마무리감을 선호하는 고객",
        "아침과 저녁 루틴에서 부담 없는 사용감을 찾는 고객",
        "과한 표현보다 정돈된 프리미엄 인상을 선호하는 고객",
      ],
      trustMessages: [
        "한국발 뷰티 감성과 정제된 브랜드 인상을 함께 전달합니다.",
        hasCertification
          ? "보유한 인증·시험 자료와 함께 제시하면 신뢰 포인트를 자연스럽게 강화할 수 있습니다."
          : "원료, 사용감, 패키지 완성도를 중심으로 신뢰 포인트를 차분하게 전달합니다.",
        "과장된 효능 표현보다 사용 경험과 첫인상 중심의 메시지로 설득력을 높입니다.",
      ],
      detailParagraphs: [
        `${rawProductName}은 매일 반복되는 세안 시간을 더 깔끔하고 기분 좋은 루틴으로 보이게 하는 데 초점을 둡니다. 제품이 닿는 순간보다 사용 후 남는 인상까지 생각한 문장으로, 깨끗함과 정돈된 이미지를 함께 전달합니다.`,
        `상세페이지에서는 제품이 주는 산뜻한 사용감, 부담 없이 이어지는 데일리 케어, 믿고 선택할 수 있는 한국발 품질 이미지를 중심으로 설득합니다. 짧고 명확한 문장으로 구매 결정을 돕되, 과장 없이 신뢰를 쌓는 흐름으로 전개합니다.`,
      ],
      overlayCopy: [
        "매일의 세안에, 더 산뜻한 마무리",
        "부담 없이 이어지는 데일리 클렌징",
        context.cta,
      ],
      cta: context.cta,
    };
  }

  if (isBeauty) {
    return {
      productName: rawProductName,
      eyebrow: "매일의 뷰티 루틴을 더 자신 있게",
      headline: "한국발 프리미엄 케어로 완성하는 또렷한 첫인상",
      lead:
        "보이는 효과를 과장하기보다, 매일 손이 가는 사용감과 단정한 브랜드 인상을 중심으로 설계한 상세페이지 초안입니다. 고객이 제품을 떠올렸을 때 바로 이해되는 문장으로 정리합니다.",
      benefitMessages: [
        "일상 속에서 자연스럽게 이어지는 데일리 케어 제품으로 포지셔닝합니다.",
        "깨끗하고 세련된 인상, 사용 후 느껴지는 편안함을 중심으로 메시지를 구성합니다.",
        "제품의 완성도와 브랜드 신뢰감을 동시에 떠올릴 수 있도록 카피 톤을 정리합니다.",
        "복잡한 설명보다 고객이 바로 이해할 수 있는 핵심 베네핏부터 먼저 보여줍니다.",
      ],
      audienceMessages: [
        "매일 꾸준히 사용할 수 있는 프리미엄 케어를 찾는 고객",
        "복잡한 기능 설명보다 신뢰감 있는 사용 경험을 중요하게 보는 고객",
        "제품 품질과 브랜드 이미지를 함께 비교하는 고객",
      ],
      trustMessages: [
        "한국발 뷰티 감성과 정제된 패키지 인상을 신뢰 포인트로 연결합니다.",
        hasCertification
          ? "인증·시험 자료가 있다면 상세페이지 하단에서 신뢰 근거로 자연스럽게 연결할 수 있습니다."
          : "성분, 품질 관리, 브랜드 스토리를 통해 믿고 선택할 이유를 차분하게 전달합니다.",
        "과한 약속보다 반복 사용하고 싶은 이유를 중심으로 설득합니다.",
      ],
      detailParagraphs: [
        `${rawProductName}은 바쁜 일상에서도 자연스럽게 손이 가는 케어 제품으로 자리 잡을 수 있도록, 편안한 사용감과 세련된 브랜드 인상을 함께 전달합니다. 고객이 제품을 처음 보는 순간부터 '믿고 써볼 만하다'는 감정을 갖도록 문장을 설계합니다.`,
        `상세페이지에서는 제품의 사용 경험, 일상 속 활용 장면, 깔끔한 비주얼, 브랜드 완성도를 한 흐름으로 연결합니다. 고객이 기능보다 먼저 분위기와 신뢰를 받아들이고, 그 다음 구매 이유를 쉽게 납득하도록 구성합니다.`,
      ],
      overlayCopy: [
        "매일의 루틴에, 믿을 수 있는 한국 케어",
        "또렷한 첫인상을 완성하는 프리미엄 데일리 케어",
        context.cta,
      ],
      cta: context.cta,
    };
  }

  if (isFood) {
    return {
      productName: rawProductName,
      eyebrow: "한국의 맛을 더 분명하게",
      headline: "한 번의 선택으로 기억되는 정직한 한국의 맛",
      lead:
        "맛의 특징을 장황하게 설명하기보다, 첫인상에서 바로 이해되는 풍미와 활용 장면을 중심으로 상세페이지 초안을 구성합니다. 제품을 떠올리는 순간 맛과 분위기가 함께 연상되도록 만드는 방향입니다.",
      benefitMessages: [
        "첫맛보다 먹고 난 뒤에도 기억에 남는 한국식 풍미를 강조합니다.",
        "식탁, 선물, 유통 제안 등 실제 사용 장면을 자연스럽게 떠올리게 합니다.",
        "정직한 원료와 한국발 제조 이미지를 신뢰 포인트로 연결합니다.",
        "짧고 강한 카피로도 제품의 매력과 활용도를 함께 전달합니다.",
      ],
      audienceMessages: [
        "익숙한 음식에 새로운 한국의 매력을 더하고 싶은 고객",
        "믿을 수 있는 원산지와 정돈된 브랜드 이미지를 중요하게 보는 고객",
        "가정용과 유통용 모두를 함께 검토하는 바이어와 소비자",
      ],
      trustMessages: [
        "한국발 식품이라는 출처와 정갈한 제품 이미지를 함께 강조합니다.",
        hasCertification
          ? "보유한 인증 자료가 있다면 풍미 설명 뒤에 신뢰 근거로 자연스럽게 연결할 수 있습니다."
          : "원료, 제조, 포장 완성도를 중심으로 신뢰를 쌓는 문장을 구성합니다.",
        "과장된 표현보다 실제 식탁에서 떠오르는 장면으로 설득력을 높입니다.",
      ],
      detailParagraphs: [
        `${rawProductName}은 한국 식품이 주는 분명한 개성과 익숙하게 즐길 수 있는 접근성을 함께 보여주는 방향으로 구성합니다. 제품을 처음 보는 고객도 맛의 이미지와 활용 장면을 쉽게 떠올릴 수 있도록 문장을 정돈합니다.`,
        `상세페이지에서는 풍미의 특징, 식탁에서의 활용, 선물용·유통용으로서의 인상, 브랜드 신뢰를 하나의 흐름으로 엮습니다. 복잡한 설명보다 기억에 남는 한 문장과 명확한 포인트로 구매 이유를 만들어냅니다.`,
      ],
      overlayCopy: [
        "정직하게 전하는 한국의 맛",
        "식탁 위에서 더 오래 기억되는 선택",
        context.cta,
      ],
      cta: context.cta,
    };
  }

  return {
    productName: rawProductName,
    eyebrow: "한국발 프리미엄 제안",
    headline: `${context.subcategory}의 매력을 더 분명하게 전달하는 상세페이지 초안`,
    lead:
      "제품 설명을 나열하기보다 고객이 바로 이해할 수 있는 핵심 장점, 사용 장면, 신뢰 포인트를 중심으로 정리한 실전용 마케팅 초안입니다.",
    benefitMessages: [
      "고객이 제품을 처음 봤을 때 바로 이해되는 핵심 장점을 먼저 제시합니다.",
      "사용 장면과 구매 이유를 한 흐름으로 묶어 상세페이지 몰입도를 높입니다.",
      "브랜드 신뢰와 제품 완성도를 동시에 떠올릴 수 있는 문장으로 정리합니다.",
      "짧은 카피와 명확한 섹션 구성으로 상세페이지와 홍보물 전환성을 높입니다.",
    ],
    audienceMessages: [
      "제품 정보를 빠르게 이해하고 싶어 하는 고객",
      "신뢰감 있는 브랜드 인상과 사용 이유를 함께 확인하는 고객",
      "복잡한 설명보다 핵심 포인트를 먼저 보는 고객",
    ],
    trustMessages: [
      "한국발 제품이라는 출처와 완성도를 신뢰 포인트로 연결합니다.",
      hasCertification
        ? "인증·시험 자료가 있다면 신뢰 섹션에서 자연스럽게 강조할 수 있습니다."
        : "품질, 사용감, 브랜드 이미지를 통해 믿고 선택할 이유를 정리합니다.",
      "구매 직전 고객이 궁금해할 포인트를 먼저 짚는 구조로 설계합니다.",
    ],
    detailParagraphs: [
      `${rawProductName}은 제품이 가진 기본 장점을 더 빠르고 분명하게 이해시키는 방향으로 정리합니다. 고객이 상세페이지를 스크롤하는 동안 핵심 혜택과 사용 이유를 자연스럽게 받아들이도록 문장 흐름을 다듬습니다.`,
      `상세페이지에서는 제품의 장점, 사용 장면, 브랜드 신뢰를 따로 분리하지 않고 하나의 구매 스토리처럼 연결합니다. 그래서 첫 화면부터 마지막 CTA까지 같은 인상을 유지할 수 있습니다.`,
    ],
    overlayCopy: [
      `${context.subcategory}의 핵심 장점만 더 선명하게`,
      "보고 바로 이해되는 상세페이지용 메시지",
      context.cta,
    ],
    cta: context.cta,
  };
}

function marketingMessages(
  plan: ExpertOrchestrationPlan | undefined,
  context: LocalizedContext,
  localizedDraft?: LocalizedDraftContent
) {
  if (localizedDraft?.benefitMessages.length) {
    return listItems(localizedDraft.benefitMessages.slice(0, 4));
  }

  if (context.locale === "ja-JP") {
    return listItems([
      "\u6bce\u65e5\u306e\u808c\u306b\u306a\u3058\u3080\u3001\u6e05\u6f54\u611f\u306e\u3042\u308b\u30b1\u30a2\u3092\u63d0\u6848\u3002",
      "\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u5370\u8c61\u3092\u3001\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u306b\u5206\u304b\u308a\u3084\u3059\u304f\u8a34\u6c42\u3002",
      "\u904e\u5ea6\u306a\u8868\u73fe\u3092\u907f\u3051\u3001\u4fe1\u983c\u611f\u3068\u5546\u54c1\u306e\u9b45\u529b\u3092\u4e21\u7acb\u3002",
      "\u5546\u54c1\u753b\u50cf\u3068\u77ed\u3044\u30b3\u30d4\u30fc\u3067\u3001SNS\u3067\u3082\u8a73\u7d30\u30da\u30fc\u30b8\u3067\u3082\u4f7f\u3044\u3084\u3059\u3044\u69cb\u6210\u3002",
    ]);
  }

  const messages =
    plan?.copyStrategy.keyMessages.length
      ? plan.copyStrategy.keyMessages
      : context.locale === "ms-MY"
        ? [
            `Tumpukan pada manfaat sebenar untuk pengguna di ${context.market}.`,
            "Gunakan bahasa yang jelas, tempatan, dan mudah dipercayai.",
            "Kekalkan satu janji utama di semua saluran promosi.",
          ]
        : [
            `Focus on what matters most to buyers in ${context.market}.`,
            "Use clear localized language and avoid inflated claims.",
            "Keep one core promise consistent across every channel.",
          ];

  return listItems(messages.slice(0, 4));
}

function postingPackageMarkup(
  plan: ExpertOrchestrationPlan | undefined,
  context: LocalizedContext
) {
  if (context.locale === "ja-JP") {
    return `
      <ul>
        <li>\u63a8\u5968\u7528\u9014: SNS\u6295\u7a3f\u3001\u5546\u54c1\u8a73\u7d30\u30da\u30fc\u30b8\u3001\u8ca9\u58f2\u4ee3\u7406\u5e97\u5411\u3051\u8cc7\u6599</li>
        <li>\u30d3\u30b8\u30e5\u30a2\u30eb\u69cb\u6210: \u88fd\u54c1\u5199\u771f\u3092\u4e2d\u5fc3\u306b\u3001\u77ed\u3044\u65e5\u672c\u8a9e\u30ad\u30e3\u30c3\u30c1\u3092\u91cd\u306d\u308b</li>
        <li>\u5fc5\u8981\u7d20\u6750: \u88fd\u54c1\u753b\u50cf\u3001\u65e5\u672c\u8a9e\u30ad\u30e3\u30c3\u30c1\u3001\u554f\u3044\u5408\u308f\u305b\u5c0e\u7dda</li>
        <li>\u516c\u958b\u524d\u30b9\u30b3\u30a2: ${plan?.qualityChecklist.totalScore || 80}/100</li>
      </ul>`;
  }

  const platforms =
    plan?.postingPackage.platforms || ["Facebook", "Instagram", "LinkedIn"];
  const assetNeeds =
    plan?.postingPackage.assetNeeds ||
    (context.locale === "ms-MY"
      ? ["Visual produk utama", "Tajuk dan kapsyen Bahasa Melayu", "CTA tempatan"]
      : ["Primary product visual", "Localized headline and caption", "Local CTA"]);

  if (context.locale === "ms-MY") {
    return `
      <ul>
        <li>Saluran disyorkan: ${platforms.join(", ")}</li>
        <li>Format visual: ${plan?.postingPackage.recommendedFormat || "Square product post with stacked message hierarchy"}</li>
        <li>Keperluan aset: ${assetNeeds.join(", ")}</li>
        <li>Skor pra-terbit: ${plan?.qualityChecklist.totalScore || 80}/100</li>
      </ul>`;
  }

  return `
      <ul>
        <li>Recommended channels: ${platforms.join(", ")}</li>
        <li>Visual format: ${plan?.postingPackage.recommendedFormat || "Square product post with stacked message hierarchy"}</li>
        <li>Asset needs: ${assetNeeds.join(", ")}</li>
        <li>Pre-publish score: ${plan?.qualityChecklist.totalScore || 80}/100</li>
      </ul>`;
}

function buildJapaneseHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  imageUrls: string[],
  context: LocalizedContext,
  headline: string,
  description: string,
  plan: ExpertOrchestrationPlan | undefined,
  localizedDraft?: LocalizedDraftContent
) {
  return `
<article class="kexport-page" data-kexport-locale="${context.locale}" data-kexport-version="v8-preview-edit">
  <section class="hero" style="border-color:${context.brandColor}">
    <p class="eyebrow">${escapeHtml(context.brandName)} \u65e5\u672c\u5411\u3051${context.subcategory}</p>
    <h1>${headline}</h1>
    <p class="lead">${description}</p>
    <a class="cta" href="#contact" style="background:${context.brandColor}">${context.cta}</a>
  </section>

  <section class="market-card">
    <h2>\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u306b\u4f1d\u308f\u308b\u88fd\u54c1\u30e1\u30c3\u30bb\u30fc\u30b8</h2>
    <p>${context.subcategory}\u304c\u3042\u305f\u3048\u308b\u4f7f\u3044\u5fc3\u5730\u3001\u6e05\u6f54\u611f\u3001\u4fe1\u983c\u611f\u3092\u3001\u65e5\u672c\u306e\u304a\u5ba2\u69d8\u306b\u3059\u3063\u3068\u4f1d\u308f\u308b\u8a00\u8449\u3067\u6574\u3048\u307e\u3057\u305f\u3002</p>
    <ul>
      ${marketingMessages(plan, context, localizedDraft)}
    </ul>
  </section>

  <section>
    <h2>\u88fd\u54c1\u30d3\u30b8\u30e5\u30a2\u30eb</h2>
    <p>\u3061\u3089\u3063\u3068\u898b\u305f\u3060\u3051\u3067\u3082\u6e05\u6f54\u611f\u3068\u4e0a\u8cea\u611f\u304c\u4f1d\u308f\u308b\u3088\u3046\u306b\u3001\u88fd\u54c1\u30d3\u30b8\u30e5\u30a2\u30eb\u3068\u77ed\u3044\u30b3\u30d4\u30fc\u3092\u4e00\u7dd2\u306b\u898b\u305b\u307e\u3059\u3002</p>
    ${imageMarkup(imageUrls, context, localizedDraft)}
  </section>

  <section>
    <h2>\u5e83\u544a\u7528\u30b3\u30d4\u30fc</h2>
    ${(localizedDraft?.advertisingParagraphs.length
      ? localizedDraft.advertisingParagraphs
      : [
          "\u6bce\u65e5\u306e\u30b9\u30ad\u30f3\u30b1\u30a2\u306b\u3001\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u5370\u8c61\u3092\u3002\u808c\u3092\u3059\u3053\u3084\u304b\u306b\u6574\u3048\u305f\u3044\u65b9\u306b\u5411\u3051\u3066\u3001\u6e05\u6f54\u611f\u3068\u4fe1\u983c\u611f\u306e\u3042\u308b\u30d3\u30b8\u30e5\u30a2\u30eb\u3067\u8a34\u6c42\u3057\u307e\u3059\u3002",
          "\u5546\u54c1\u306e\u7279\u9577\u3084\u6210\u5206\u60c5\u5831\u304c\u78ba\u8a8d\u3067\u304d\u308b\u5834\u5408\u306f\u3001\u3053\u306e\u6587\u7ae0\u3092\u52b9\u679c\u30fb\u4f7f\u7528\u611f\u30fb\u304a\u3059\u3059\u3081\u30b7\u30fc\u30f3\u306b\u5408\u308f\u305b\u3066\u3055\u3089\u306b\u5177\u4f53\u5316\u3067\u304d\u307e\u3059\u3002",
        ])
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join("")}
  </section>

  <section>
    <h2>\u6295\u7a3f\u30fb\u8ca9\u4fc3\u7528\u30d1\u30c3\u30b1\u30fc\u30b8</h2>
    <p>SNS\u6295\u7a3f\u3001\u5546\u54c1\u8a73\u7d30\u30da\u30fc\u30b8\u3001\u8ca9\u58f2\u4ee3\u7406\u5e97\u5411\u3051\u8cc7\u6599\u306b\u4f7f\u3044\u56de\u305b\u308b\u3088\u3046\u3001\u77ed\u3044\u30b3\u30d4\u30fc\u3068\u88fd\u54c1\u5199\u771f\u3092\u4e2d\u5fc3\u306b\u69cb\u6210\u3057\u3066\u3044\u307e\u3059\u3002</p>
    ${postingPackageMarkup(plan, context)}
  </section>

  <section>
    <h2>\u53c2\u8003\u60c5\u5831</h2>
    <ul>${linkMarkup(extracts, context)}</ul>
    <ul>${fileMarkup(input, "\u53c2\u8003\u30d5\u30a1\u30a4\u30eb\u306f\u307e\u3060\u3042\u308a\u307e\u305b\u3093\u3002", context)}</ul>
  </section>

  <section>
    <h2>\u516c\u958b\u524d\u30c1\u30a7\u30c3\u30af</h2>
    <ul>
      <li>${context.compliance}</li>
      <li>\u6210\u5206\u8868\u793a\u3001\u4f7f\u7528\u4e0a\u306e\u6ce8\u610f\u3001\u52b9\u679c\u8868\u73fe\u306f\u3001\u5b9f\u969b\u306e\u8cc7\u6599\u306b\u57fa\u3065\u3044\u3066\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002</li>
    </ul>
  </section>
</article>`;
}

function buildMalayHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  imageUrls: string[],
  context: LocalizedContext,
  headline: string,
  description: string,
  plan: ExpertOrchestrationPlan | undefined,
  localizedDraft?: LocalizedDraftContent
) {
  return `
<article class="kexport-page" data-kexport-locale="${context.locale}" data-kexport-version="v8-preview-edit">
  <section class="hero" style="border-color:${context.brandColor}">
    <p class="eyebrow">${escapeHtml(context.brandName)} untuk ${context.market}</p>
    <h1>${headline}</h1>
    <p class="lead">${description}</p>
    <a class="cta" href="#hubungi" style="background:${context.brandColor}">${context.cta}</a>
  </section>

  <section class="market-card">
    <h2>Mesej produk untuk pengguna Malaysia</h2>
    <p>Mesej ini menonjolkan manfaat utama, rasa premium, dan keyakinan yang sesuai dengan jangkaan pembeli Malaysia.</p>
    <ul>${marketingMessages(plan, context, localizedDraft)}</ul>
  </section>

  <section>
    <h2>Visual produk yang boleh diterbitkan</h2>
    <p>Visual produk disusun untuk terus menyampaikan keyakinan, kegunaan harian, dan imej premium pada pandangan pertama.</p>
    ${imageMarkup(imageUrls, context, localizedDraft)}
  </section>

  <section>
    <h2>Cerita produk</h2>
    ${(localizedDraft?.advertisingParagraphs.length
      ? localizedDraft.advertisingParagraphs
      : [
          `${context.subcategory} ini diposisikan untuk pembeli yang menghargai kualiti, rasa premium, dan pengalaman jenama yang yakin.`,
          plan?.marketBrief.summary || "Salinan ini boleh diedit semula mengikut bahan sebenar, bukti pensijilan, dan kelebihan produk.",
        ])
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join("")}
  </section>

  <section>
    <h2>Pakej promosi berbilang saluran</h2>
    <p>Kandungan ini disediakan supaya boleh digunakan semula sebagai halaman produk, katalog digital, iklan sosial, dan bahan pengedar tempatan.</p>
    ${postingPackageMarkup(plan, context)}
  </section>

  <section>
    <h2>Rujukan produk</h2>
    <ul>${linkMarkup(extracts, context)}</ul>
    <ul>${fileMarkup(input, "Tiada fail dimuat naik. Draf ini boleh dijana daripada pautan sahaja.", context)}</ul>
  </section>

  <section>
    <h2>Semakan sebelum terbit</h2>
    <ul>
      <li>${context.compliance}</li>
      <li>Semak label bahan, arahan penggunaan, dan tuntutan pemasaran sebelum diterbitkan.</li>
    </ul>
  </section>
</article>`;
}

function buildEnglishHtml(
  projectId: string,
  input: ProjectInputState,
  extracts: LinkExtract[],
  imageUrls: string[],
  context: LocalizedContext,
  headline: string,
  description: string,
  plan: ExpertOrchestrationPlan | undefined,
  localizedDraft?: LocalizedDraftContent
) {
  return `
<article class="kexport-page" data-kexport-locale="${context.locale}" data-kexport-version="v8-preview-edit">
  <section class="hero" style="border-color:${context.brandColor}">
    <p class="eyebrow">${escapeHtml(context.brandName)} for ${escapeHtml(context.market)}</p>
    <h1>${headline}</h1>
    <p class="lead">${description}</p>
    <a class="cta" href="#contact" style="background:${context.brandColor}">${context.cta}</a>
  </section>

  <section class="market-card">
    <h2>Product message for local buyers</h2>
    <p>The page leads with everyday appeal, premium Korean quality, and a clean, trustworthy first impression for local buyers.</p>
    <ul>${marketingMessages(plan, context, localizedDraft)}</ul>
  </section>

  <section>
    <h2>Publishable Product Visuals</h2>
    <p>Product visuals are arranged to deliver trust, clarity, and daily-use appeal at first glance.</p>
    ${imageMarkup(imageUrls, context, localizedDraft)}
  </section>

  <section>
    <h2>Product Story</h2>
    ${(localizedDraft?.advertisingParagraphs.length
      ? localizedDraft.advertisingParagraphs
      : [
          `This ${context.subcategory} is positioned for buyers who value quality, trust, and a polished brand experience.`,
          plan?.marketBrief.summary || "The Korean draft is rewritten into local marketing language before publishing.",
        ])
      .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
      .join("")}
  </section>

  <section>
    <h2>Core Marketing Messages</h2>
    <ul>${marketingMessages(plan, context, localizedDraft)}</ul>
  </section>

  <section>
    <h2>Multi-Channel Promotion Package</h2>
    <p>This content is structured for reuse across product pages, digital catalogs, social ads, and distributor-facing materials.</p>
    ${postingPackageMarkup(plan, context)}
  </section>

  <section>
    <h2>Product References</h2>
    <ul>${linkMarkup(extracts, context)}</ul>
    <ul>${fileMarkup(input, "No files were uploaded. This draft can be generated from links only.", context)}</ul>
  </section>

  <section>
    <h2>Pre-Publish Checks</h2>
    <ul>
      <li>${context.compliance}</li>
    </ul>
  </section>
</article>`;
}
