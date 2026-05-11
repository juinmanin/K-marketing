export const COUNTRY_OPTIONS = [
  { code: "US", name: "미국", language: "English", currency: "USD", dateFormat: "MM/DD/YYYY", unitSystem: "imperial" },
  { code: "JP", name: "일본", language: "日本語", currency: "JPY", dateFormat: "YYYY/MM/DD", unitSystem: "metric" },
  { code: "VN", name: "베트남", language: "Tiếng Việt", currency: "VND", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
  { code: "TH", name: "태국", language: "ไทย", currency: "THB", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
  { code: "ID", name: "인도네시아", language: "Bahasa Indonesia", currency: "IDR", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
  { code: "MY", name: "말레이시아", language: "Bahasa Melayu", currency: "MYR", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
  { code: "SG", name: "싱가포르", language: "English", currency: "SGD", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
  { code: "CN", name: "중국", language: "中文", currency: "CNY", dateFormat: "YYYY/MM/DD", unitSystem: "metric" },
  { code: "DE", name: "독일", language: "Deutsch", currency: "EUR", dateFormat: "DD.MM.YYYY", unitSystem: "metric" },
  { code: "AE", name: "UAE", language: "Arabic", currency: "AED", dateFormat: "DD/MM/YYYY", unitSystem: "metric" },
] as const;

export const CATEGORY_OPTIONS = [
  { id: "CAT-01", name: "공산품", subcategories: ["전자기기", "기계부품", "생활용품", "의류/섬유", "화장품"] },
  { id: "CAT-02", name: "수산품", subcategories: ["신선 수산물", "건어물", "수산가공식품", "해조류"] },
  { id: "CAT-03", name: "농산품", subcategories: ["신선 채소/과일", "곡류", "가공 농산물", "유기농 제품"] },
  { id: "CAT-04", name: "생필품", subcategories: ["세제/청소용품", "위생용품", "식품/음료", "주방용품"] },
  { id: "CAT-05", name: "특산품", subcategories: ["지역 특산 식품", "공예품", "전통 제품", "프리미엄 선물"] },
  { id: "CAT-06", name: "기타", subcategories: ["사용자 정의"] },
] as const;

export const SOCIAL_PLATFORMS = [
  "Facebook",
  "Instagram",
  "Threads",
  "X",
  "YouTube Shorts",
  "LinkedIn",
  "TikTok",
] as const;

export const EXPORT_FORMATS = ["HTML", "PDF", "DOCX"] as const;

export interface KexportSettings {
  profile: {
    name: string;
    email: string;
    company: string;
    uiLanguage: "ko" | "en" | "ja" | "zh-CN";
  };
  projectDefaults: {
    countryCode: string;
    countryName: string;
    contentLanguage: string;
    categoryId: string;
    categoryName: string;
    subcategories: string[];
    currency: string;
    dateFormat: string;
    unitSystem: "metric" | "imperial";
    complianceFocus: string;
  };
  brandGuide: {
    brandName: string;
    tagline: string;
    tone: "전문적" | "감성적" | "간결/임팩트" | "친근한 구어체";
    primaryColor: string;
    logoUrl: string;
    defaultCta: string;
  };
  inputPipeline: {
    maxFiles: number;
    maxUrls: number;
    autoCrawl: boolean;
    extractImages: boolean;
    fallbackToManualInput: boolean;
  };
  social: {
    platforms: string[];
    hashtagCount: number;
    includeShorts: boolean;
    imageFormat: "square" | "story" | "wide";
  };
  export: {
    formats: string[];
    autosaveSeconds: number;
  };
  ai: {
    provider: "openai" | "gemini";
    imageModel: "gpt-image-2";
    imageQuality: "low" | "medium" | "high";
    imagePromptGuide: string;
    media: {
      imageProvider: "gemini";
      geminiImageModel: string;
      videoProvider: "higgsfield";
      higgsfieldBaseUrl: string;
      higgsfieldDuration: 5 | 10;
      higgsfieldResolution: "480p" | "720p" | "1080p";
      voiceProvider: "elevenlabs";
      elevenLabsVoiceId: string;
      elevenLabsModel: string;
    };
  };
  billing: {
    plan: "Free" | "Starter" | "Pro" | "Enterprise";
    monthlyQuota: number;
  };
}

export const DEFAULT_SETTINGS: KexportSettings = {
  profile: {
    name: "사용자",
    email: "user@email.com",
    company: "KExport Demo",
    uiLanguage: "ko",
  },
  projectDefaults: {
    countryCode: "US",
    countryName: "미국",
    contentLanguage: "English",
    categoryId: "CAT-05",
    categoryName: "특산품",
    subcategories: ["프리미엄 선물"],
    currency: "USD",
    dateFormat: "MM/DD/YYYY",
    unitSystem: "imperial",
    complianceFocus: "FDA 기준 건강 효능 표현 제한",
  },
  brandGuide: {
    brandName: "KExport",
    tagline: "AI 기반 해외 마케팅 자동화",
    tone: "전문적",
    primaryColor: "#6d5dfc",
    logoUrl: "",
    defaultCta: "Contact us for export partnership",
  },
  inputPipeline: {
    maxFiles: 10,
    maxUrls: 3,
    autoCrawl: true,
    extractImages: true,
    fallbackToManualInput: true,
  },
  social: {
    platforms: ["Facebook", "Instagram", "LinkedIn"],
    hashtagCount: 15,
    includeShorts: true,
    imageFormat: "square",
  },
  export: {
    formats: ["HTML", "PDF", "DOCX"],
    autosaveSeconds: 30,
  },
  ai: {
    provider: "openai",
    imageModel: "gpt-image-2",
    imageQuality: "medium",
    imagePromptGuide:
      "Use the company's base product image as the hero reference. Create premium export-ready advertising visuals with refined lighting, clean negative space, short localized copy, and a polished ecommerce detail-page mood. Remove or cover unwanted Korean text before redesigning.",
    media: {
      imageProvider: "gemini",
      geminiImageModel: "gemini-2.5-flash-image",
      videoProvider: "higgsfield",
      higgsfieldBaseUrl: "https://higgsfieldapi.com/api/v1",
      higgsfieldDuration: 5,
      higgsfieldResolution: "720p",
      voiceProvider: "elevenlabs",
      elevenLabsVoiceId: "JBFqnCBsd6RMkjVDRZzb",
      elevenLabsModel: "eleven_multilingual_v2",
    },
  },
  billing: {
    plan: "Free",
    monthlyQuota: 5,
  },
};

const SETTINGS_KEY = "kexport:settings:v1";

export function mergeSettings(value: Partial<KexportSettings>): KexportSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...value,
    profile: { ...DEFAULT_SETTINGS.profile, ...value.profile },
    projectDefaults: {
      ...DEFAULT_SETTINGS.projectDefaults,
      ...value.projectDefaults,
    },
    brandGuide: { ...DEFAULT_SETTINGS.brandGuide, ...value.brandGuide },
    inputPipeline: { ...DEFAULT_SETTINGS.inputPipeline, ...value.inputPipeline },
    social: { ...DEFAULT_SETTINGS.social, ...value.social },
    export: { ...DEFAULT_SETTINGS.export, ...value.export },
    ai: {
      ...DEFAULT_SETTINGS.ai,
      ...value.ai,
      media: { ...DEFAULT_SETTINGS.ai.media, ...value.ai?.media },
    },
    billing: { ...DEFAULT_SETTINGS.billing, ...value.billing },
  };
}

export function getKexportSettings(): KexportSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return mergeSettings(JSON.parse(raw) as Partial<KexportSettings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveKexportSettings(settings: KexportSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn("KExport settings local save failed", error);
  }
  window.dispatchEvent(new CustomEvent("kexport:settings-updated", { detail: settings }));
}

export function getCountryDefaults(countryCode: string) {
  return COUNTRY_OPTIONS.find((country) => country.code === countryCode) || COUNTRY_OPTIONS[0];
}

export function getCategoryDefaults(categoryId: string) {
  return CATEGORY_OPTIONS.find((category) => category.id === categoryId) || CATEGORY_OPTIONS[0];
}
