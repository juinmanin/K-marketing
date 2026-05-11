"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  CreditCard,
  FileDown,
  Globe,
  KeyRound,
  Loader2,
  Mic,
  Palette,
  RotateCcw,
  Save,
  Share2,
  Shield,
  Trash2,
  UploadCloud,
  User,
  Video,
} from "lucide-react";
import {
  CATEGORY_OPTIONS,
  COUNTRY_OPTIONS,
  DEFAULT_SETTINGS,
  EXPORT_FORMATS,
  SOCIAL_PLATFORMS,
  getCategoryDefaults,
  getCountryDefaults,
  getKexportSettings,
  saveKexportSettings,
  type KexportSettings,
} from "@/lib/settings";

const PLAN_QUOTAS = {
  Free: 5,
  Starter: 30,
  Pro: 100,
  Enterprise: 9999,
};

type MediaProvider = "gemini" | "higgsfield" | "elevenlabs";

const MEDIA_PROVIDERS: Array<{ id: MediaProvider; label: string; hint: string }> = [
  { id: "gemini", label: "Gemini", hint: "Scene Image Prompt -> image" },
  { id: "higgsfield", label: "Higgsfield", hint: "Scene Veo3 prompt -> video job" },
  { id: "elevenlabs", label: "ElevenLabs", hint: "Scene Narration -> voice" },
];

function emptyMediaStatus() {
  return Object.fromEntries(
    MEDIA_PROVIDERS.map((provider) => [
      provider.id,
      {
        configured: false,
        source: "none",
        maskedKey: "",
      },
    ])
  ) as Record<MediaProvider, { configured: boolean; source: string; maskedKey: string }>;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<KexportSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [mediaKeyInputs, setMediaKeyInputs] = useState<Record<MediaProvider, string>>({
    gemini: "",
    higgsfield: "",
    elevenlabs: "",
  });
  const [mediaStatus, setMediaStatus] = useState(emptyMediaStatus);
  const [mediaBusy, setMediaBusy] = useState<MediaProvider | null>(null);
  const [apiStatus, setApiStatus] = useState<{
    configured: boolean;
    source: "admin" | "server" | "none";
    maskedKey: string;
    message: string;
    companyId?: string;
    storage?: string;
  }>({
    configured: false,
    source: "none",
    maskedKey: "",
    message: "API 키 상태를 확인하는 중입니다.",
  });
  const [apiBusy, setApiBusy] = useState(false);

  useEffect(() => {
    setSettings(getKexportSettings());
  }, []);

  useEffect(() => {
    void loadApiStatus();
    void loadMediaStatus();
  }, []);

  const selectedCategory = useMemo(
    () => getCategoryDefaults(settings.projectDefaults.categoryId),
    [settings.projectDefaults.categoryId]
  );

  const update = (patch: Partial<KexportSettings>) => {
    setSettings((current) => ({
      ...current,
      ...patch,
      profile: { ...current.profile, ...patch.profile },
      projectDefaults: {
        ...current.projectDefaults,
        ...patch.projectDefaults,
      },
      brandGuide: { ...current.brandGuide, ...patch.brandGuide },
      inputPipeline: { ...current.inputPipeline, ...patch.inputPipeline },
      social: { ...current.social, ...patch.social },
      export: { ...current.export, ...patch.export },
      ai: { ...current.ai, ...patch.ai },
      billing: { ...current.billing, ...patch.billing },
    }));
    setSaved(false);
  };

  const loadApiStatus = async () => {
    try {
      const response = await fetch("/api/admin/ai-key", { cache: "no-store" });
      const result = await response.json();
      setApiStatus({
        configured: Boolean(result.configured),
        source: result.source || "none",
        maskedKey: result.maskedKey || "",
        companyId: result.companyId,
        storage: result.storage,
        message: result.message || "API 키 상태를 확인했습니다.",
      });
    } catch {
      setApiStatus({
        configured: false,
        source: "none",
        maskedKey: "",
        message: "API 키 상태를 불러오지 못했습니다.",
      });
    }
  };

  const loadMediaStatus = async () => {
    try {
      const response = await fetch("/api/admin/media-keys", { cache: "no-store" });
      const result = await response.json();
      setMediaStatus({
        ...emptyMediaStatus(),
        ...(result.providers || {}),
      });
    } catch {
      setMediaStatus(emptyMediaStatus());
    }
  };

  const saveMediaKey = async (provider: MediaProvider) => {
    setMediaBusy(provider);
    try {
      const response = await fetch("/api/admin/media-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey: mediaKeyInputs[provider],
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Media API key save failed.");
      setMediaStatus((current) => ({
        ...current,
        [provider]: {
          configured: true,
          source: result.source || "admin",
          maskedKey: result.maskedKey || "",
        },
      }));
      setMediaKeyInputs((current) => ({ ...current, [provider]: "" }));
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Media API key save failed.");
    } finally {
      setMediaBusy(null);
    }
  };

  const deleteMediaKey = async (provider: MediaProvider) => {
    setMediaBusy(provider);
    try {
      const response = await fetch("/api/admin/media-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const result = await response.json().catch(() => ({}));
      setMediaStatus((current) => ({
        ...current,
        [provider]: {
          configured: Boolean(result.configured),
          source: result.source || "none",
          maskedKey: result.maskedKey || "",
        },
      }));
      setMediaKeyInputs((current) => ({ ...current, [provider]: "" }));
    } finally {
      setMediaBusy(null);
    }
  };

  const saveApiKey = async () => {
    setApiBusy(true);
    try {
      const response = await fetch("/api/admin/ai-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKeyInput,
          companyName: settings.profile.company,
          test: true,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "API 키 저장에 실패했습니다.");
      }
      setApiStatus({
        configured: true,
        source: result.source || "admin",
        maskedKey: result.maskedKey || "",
        companyId: result.companyId,
        storage: result.storage,
        message: result.message || "API 키가 저장되었습니다.",
      });
      setApiKeyInput("");
    } catch (error) {
      setApiStatus((current) => ({
        ...current,
        message:
          error instanceof Error
            ? error.message
            : "API 키 저장에 실패했습니다.",
      }));
    } finally {
      setApiBusy(false);
    }
  };

  const deleteApiKey = async () => {
    setApiBusy(true);
    try {
      const response = await fetch("/api/admin/ai-key", { method: "DELETE" });
      const result = await response.json();
      setApiStatus({
        configured: Boolean(result.configured),
        source: result.source || "none",
        maskedKey: result.maskedKey || "",
        companyId: result.companyId,
        storage: result.storage,
        message: result.message || "관리자 API 키를 삭제했습니다.",
      });
      setApiKeyInput("");
    } catch {
      setApiStatus((current) => ({
        ...current,
        message: "관리자 API 키 삭제에 실패했습니다.",
      }));
    } finally {
      setApiBusy(false);
    }
  };

  const handleCountry = (countryCode: string) => {
    const country = getCountryDefaults(countryCode);
    update({
      projectDefaults: {
        ...settings.projectDefaults,
        countryCode: country.code,
        countryName: country.name,
        contentLanguage: country.language,
        currency: country.currency,
        dateFormat: country.dateFormat,
        unitSystem: country.unitSystem,
      },
    });
  };

  const handleCategory = (categoryId: string) => {
    const category = getCategoryDefaults(categoryId);
    update({
      projectDefaults: {
        ...settings.projectDefaults,
        categoryId: category.id,
        categoryName: category.name,
        subcategories: [category.subcategories[0]],
      },
    });
  };

  const toggleArrayValue = (values: string[], value: string) =>
    values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];

  const save = () => {
    saveKexportSettings(settings);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const reset = () => {
    setSettings(DEFAULT_SETTINGS);
    saveKexportSettings(DEFAULT_SETTINGS);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">설정</h1>
          <p className="mt-1 text-gray-400">
            PRD 기준으로 계정, 브랜드 가이드, 현지화, 입력 파이프라인, SNS 패키지 기본값을 관리합니다.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            초기화
          </button>
          <button
            onClick={save}
            className="inline-flex items-center gap-2 rounded-xl gradient-bg px-5 py-2 text-sm font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110"
          >
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? "저장됨" : "설정 저장"}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass-card p-5">
          <SectionTitle icon={User} title="계정" desc="PRD /settings: 계정 설정" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <TextField
              label="이름"
              value={settings.profile.name}
              onChange={(name) => update({ profile: { ...settings.profile, name } })}
            />
            <TextField
              label="회사"
              value={settings.profile.company}
              onChange={(company) => update({ profile: { ...settings.profile, company } })}
            />
            <TextField
              label="이메일"
              value={settings.profile.email}
              onChange={(email) => update({ profile: { ...settings.profile, email } })}
            />
            <SelectField
              label="서비스 UI 언어"
              value={settings.profile.uiLanguage}
              onChange={(uiLanguage) =>
                update({
                  profile: {
                    ...settings.profile,
                    uiLanguage: uiLanguage as KexportSettings["profile"]["uiLanguage"],
                  },
                })
              }
              options={[
                ["ko", "한국어"],
                ["en", "English"],
                ["ja", "日本語"],
                ["zh-CN", "中文(简体)"],
              ]}
            />
          </div>
        </section>

        <section className="glass-card p-5">
          <SectionTitle icon={Palette} title="브랜드 가이드" desc="SNS 이미지와 상세페이지에 적용할 브랜드 기본값" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <TextField
              label="브랜드명"
              value={settings.brandGuide.brandName}
              onChange={(brandName) =>
                update({ brandGuide: { ...settings.brandGuide, brandName } })
              }
            />
            <TextField
              label="태그라인"
              value={settings.brandGuide.tagline}
              onChange={(tagline) =>
                update({ brandGuide: { ...settings.brandGuide, tagline } })
              }
            />
            <SelectField
              label="콘텐츠 톤"
              value={settings.brandGuide.tone}
              onChange={(tone) =>
                update({
                  brandGuide: {
                    ...settings.brandGuide,
                    tone: tone as KexportSettings["brandGuide"]["tone"],
                  },
                })
              }
              options={["전문적", "감성적", "간결/임팩트", "친근한 구어체"].map((tone) => [tone, tone])}
            />
            <TextField
              label="CTA 문구"
              value={settings.brandGuide.defaultCta}
              onChange={(defaultCta) =>
                update({ brandGuide: { ...settings.brandGuide, defaultCta } })
              }
            />
            <label className="block text-sm text-gray-400">
              브랜드 컬러
              <input
                type="color"
                value={settings.brandGuide.primaryColor}
                onChange={(event) =>
                  update({
                    brandGuide: {
                      ...settings.brandGuide,
                      primaryColor: event.target.value,
                    },
                  })
                }
                className="mt-2 h-10 w-full rounded-xl border border-white/[0.06] bg-surface-100/50"
              />
            </label>
            <TextField
              label="로고 URL"
              value={settings.brandGuide.logoUrl}
              onChange={(logoUrl) =>
                update({ brandGuide: { ...settings.brandGuide, logoUrl } })
              }
            />
          </div>
        </section>
      </div>

      <section className="glass-card p-5">
        <SectionTitle icon={Globe} title="현지화 및 카테고리" desc="30개국 현지화, 카테고리별 AI 프롬프트, 규제 표기 기본값" />
        <div className="mt-5 grid gap-3 lg:grid-cols-4 sm:grid-cols-2">
          <SelectField
            label="타겟 국가"
            value={settings.projectDefaults.countryCode}
            onChange={handleCountry}
            options={COUNTRY_OPTIONS.map((country) => [country.code, country.name])}
          />
          <SelectField
            label="제품 카테고리"
            value={settings.projectDefaults.categoryId}
            onChange={handleCategory}
            options={CATEGORY_OPTIONS.map((category) => [category.id, category.name])}
          />
          <SelectField
            label="서브카테고리"
            value={settings.projectDefaults.subcategories[0] || ""}
            onChange={(subcategory) =>
              update({
                projectDefaults: {
                  ...settings.projectDefaults,
                  subcategories: [subcategory],
                },
              })
            }
            options={selectedCategory.subcategories.map((subcategory) => [subcategory, subcategory])}
          />
          <TextField
            label="검수 기준"
            value={settings.projectDefaults.complianceFocus}
            onChange={(complianceFocus) =>
              update({
                projectDefaults: {
                  ...settings.projectDefaults,
                  complianceFocus,
                },
              })
            }
          />
          <ReadOnly label="생성 언어" value={settings.projectDefaults.contentLanguage} />
          <ReadOnly label="통화" value={settings.projectDefaults.currency} />
          <ReadOnly label="날짜 형식" value={settings.projectDefaults.dateFormat} />
          <ReadOnly
            label="단위"
            value={settings.projectDefaults.unitSystem === "imperial" ? "야드파운드법" : "미터법"}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass-card p-5">
          <SectionTitle icon={UploadCloud} title="입력 파이프라인" desc="파일 업로드와 URL 크롤링 정책" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <NumberField
              label="최대 파일 수"
              value={settings.inputPipeline.maxFiles}
              min={1}
              max={10}
              onChange={(maxFiles) =>
                update({ inputPipeline: { ...settings.inputPipeline, maxFiles } })
              }
            />
            <NumberField
              label="최대 URL 수"
              value={settings.inputPipeline.maxUrls}
              min={1}
              max={3}
              onChange={(maxUrls) =>
                update({ inputPipeline: { ...settings.inputPipeline, maxUrls } })
              }
            />
          </div>
          <div className="mt-4 grid gap-2">
            <Toggle
              label="URL 자동 크롤링"
              checked={settings.inputPipeline.autoCrawl}
              onChange={(autoCrawl) =>
                update({ inputPipeline: { ...settings.inputPipeline, autoCrawl } })
              }
            />
            <Toggle
              label="링크/파일 이미지 자동 추출"
              checked={settings.inputPipeline.extractImages}
              onChange={(extractImages) =>
                update({ inputPipeline: { ...settings.inputPipeline, extractImages } })
              }
            />
            <Toggle
              label="크롤링 실패 시 수동 입력 폴백"
              checked={settings.inputPipeline.fallbackToManualInput}
              onChange={(fallbackToManualInput) =>
                update({
                  inputPipeline: {
                    ...settings.inputPipeline,
                    fallbackToManualInput,
                  },
                })
              }
            />
          </div>
        </section>

        <section className="glass-card p-5">
          <SectionTitle icon={Share2} title="SNS 2차 가공" desc="PRD 기준 7개 플랫폼 패키지 기본값" />
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {SOCIAL_PLATFORMS.map((platform) => (
              <Toggle
                key={platform}
                label={platform}
                checked={settings.social.platforms.includes(platform)}
                onChange={() =>
                  update({
                    social: {
                      ...settings.social,
                      platforms: toggleArrayValue(settings.social.platforms, platform),
                    },
                  })
                }
              />
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <NumberField
              label="해시태그 수"
              value={settings.social.hashtagCount}
              min={1}
              max={30}
              onChange={(hashtagCount) =>
                update({ social: { ...settings.social, hashtagCount } })
              }
            />
            <SelectField
              label="이미지 규격"
              value={settings.social.imageFormat}
              onChange={(imageFormat) =>
                update({
                  social: {
                    ...settings.social,
                    imageFormat: imageFormat as KexportSettings["social"]["imageFormat"],
                  },
                })
              }
              options={[
                ["square", "1080x1080"],
                ["story", "1080x1920"],
                ["wide", "1200x628"],
              ]}
            />
            <Toggle
              label="Shorts 포함"
              checked={settings.social.includeShorts}
              onChange={(includeShorts) =>
                update({ social: { ...settings.social, includeShorts } })
              }
            />
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass-card p-5">
          <SectionTitle icon={FileDown} title="저장 및 내보내기" desc="HTML / DOCX / PDF 저장 형식과 자동 저장" />
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {EXPORT_FORMATS.map((format) => (
              <Toggle
                key={format}
                label={format}
                checked={settings.export.formats.includes(format)}
                onChange={() =>
                  update({
                    export: {
                      ...settings.export,
                      formats: toggleArrayValue(settings.export.formats, format),
                    },
                  })
                }
              />
            ))}
          </div>
          <div className="mt-4 max-w-xs">
            <NumberField
              label="자동 저장 간격(초)"
              value={settings.export.autosaveSeconds}
              min={10}
              max={120}
              onChange={(autosaveSeconds) =>
                update({ export: { ...settings.export, autosaveSeconds } })
              }
            />
          </div>
        </section>

        <section className="glass-card p-5">
          <SectionTitle icon={CreditCard} title="요금제" desc="PRD 플랜 구성에 따른 월 생성 한도" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <SelectField
              label="플랜"
              value={settings.billing.plan}
              onChange={(plan) =>
                update({
                  billing: {
                    plan: plan as KexportSettings["billing"]["plan"],
                    monthlyQuota: PLAN_QUOTAS[plan as keyof typeof PLAN_QUOTAS],
                  },
                })
              }
              options={Object.keys(PLAN_QUOTAS).map((plan) => [plan, plan])}
            />
            <ReadOnly
              label="월 생성 한도"
              value={
                settings.billing.monthlyQuota >= 9999
                  ? "무제한"
                  : `${settings.billing.monthlyQuota}건`
              }
            />
          </div>
        </section>
      </div>

      <section className="glass-card p-5">
        <SectionTitle
          icon={KeyRound}
          title="AI API 및 이미지 생성"
          desc="각자가 보유한 API 키를 입력해 이미지, 영상, 음성 생성을 바로 연결합니다."
        />
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="rounded-2xl border border-white/[0.06] bg-surface-100/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">OpenAI API 키</p>
                <p className="mt-1 text-xs leading-5 text-gray-500">
                  입력한 키는 이 컴퓨터의 브라우저에만 암호화된 HttpOnly 쿠키로 저장됩니다. 서버 DB나 다른 사용자에게 공유하지 않습니다.
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  apiStatus.configured
                    ? "bg-emerald-500/10 text-emerald-300"
                    : "bg-amber-500/10 text-amber-300"
                }`}
              >
                {apiStatus.configured ? "연결됨" : "미설정"}
              </span>
            </div>
            <div className="mt-4 grid gap-3">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(event) => setApiKeyInput(event.target.value)}
                placeholder="sk-..."
                autoComplete="off"
                className="w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={saveApiKey}
                  disabled={apiBusy || apiKeyInput.trim().length < 10}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {apiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  저장 및 연결 확인
                </button>
                <button
                  type="button"
                  onClick={deleteApiKey}
                  disabled={apiBusy || apiStatus.source !== "admin"}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-200 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  관리자 키 삭제
                </button>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-surface-200/30 px-3 py-2 text-xs leading-5 text-gray-400">
                <p>현재 소스: {apiStatus.source === "admin" ? "이 컴퓨터의 로컬 키" : apiStatus.source === "server" ? "서버 기본 키" : "없음"}</p>
                <p>저장 위치: {apiStatus.storage === "server-env" ? "서버 환경 변수" : apiStatus.storage === "local-cookie" ? "이 브라우저의 암호화 HttpOnly 쿠키" : "아직 저장되지 않음"}</p>
                {apiStatus.companyId && <p>Company ID: {apiStatus.companyId}</p>}
                {apiStatus.maskedKey && <p>키 표시: {apiStatus.maskedKey}</p>}
                <p>{apiStatus.message}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.06] bg-surface-100/30 p-4 lg:col-span-2">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Shortform media APIs</p>
                <p className="mt-1 text-xs leading-5 text-gray-500">
                  Scene 패키지의 Image Prompt, Veo3, Narration을 실제 이미지, 영상 작업, 음성으로 생성합니다. Gemini, Higgsfield, ElevenLabs 키도 이 컴퓨터에만 저장됩니다.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {MEDIA_PROVIDERS.map((provider) => {
                const status = mediaStatus[provider.id];
                const busy = mediaBusy === provider.id;
                return (
                  <div key={provider.id} className="rounded-xl border border-white/[0.06] bg-surface-200/20 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">{provider.label}</p>
                        <p className="mt-1 text-[11px] leading-4 text-gray-500">{provider.hint}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                          status.configured
                            ? "bg-emerald-500/10 text-emerald-300"
                            : "bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {status.configured ? "ready" : "need key"}
                      </span>
                    </div>
                    <input
                      type="password"
                      value={mediaKeyInputs[provider.id]}
                      onChange={(event) =>
                        setMediaKeyInputs((current) => ({
                          ...current,
                          [provider.id]: event.target.value,
                        }))
                      }
                      placeholder={`${provider.label} API key`}
                      autoComplete="off"
                      className="mt-3 w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => saveMediaKey(provider.id)}
                        disabled={busy || mediaKeyInputs[provider.id].trim().length < 8}
                        className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        저장
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMediaKey(provider.id)}
                        disabled={busy || !status.configured || status.source === "server"}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        삭제
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] leading-4 text-gray-500">
                      {status.source === "admin" ? "local encrypted cookie" : status.source === "server" ? "server env" : "not configured"}
                      {status.maskedKey ? ` · ${status.maskedKey}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <ReadOnly label="이미지 모델" value={settings.ai.imageModel} />
              <SelectField
                label="기본 생성 품질"
                value={settings.ai.imageQuality}
                onChange={(imageQuality) =>
                  update({
                    ai: {
                      ...settings.ai,
                      imageQuality: imageQuality as KexportSettings["ai"]["imageQuality"],
                    },
                  })
                }
                options={[
                  ["low", "빠르게"],
                  ["medium", "균형"],
                  ["high", "고품질"],
                ]}
              />
            </div>
            <TextAreaField
              label="회사 기본 광고 이미지 프롬프트"
              value={settings.ai.imagePromptGuide}
              rows={6}
              onChange={(imagePromptGuide) =>
                update({
                  ai: {
                    ...settings.ai,
                    imagePromptGuide,
                  },
                })
              }
            />
            <div className="grid gap-3 rounded-xl border border-white/[0.06] bg-surface-100/30 p-4">
              <div className="flex items-start gap-3">
                <Mic className="mt-0.5 h-4 w-4 text-brand-300" />
                <div>
                  <p className="text-sm font-semibold text-white">Shortform generation defaults</p>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Scene별 이미지, 영상, 나레이션 생성에 사용할 기본 모델입니다.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <TextField
                  label="Gemini image model"
                  value={settings.ai.media.geminiImageModel}
                  onChange={(geminiImageModel) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: { ...settings.ai.media, geminiImageModel },
                      },
                    })
                  }
                />
                <TextField
                  label="Higgsfield base URL"
                  value={settings.ai.media.higgsfieldBaseUrl}
                  onChange={(higgsfieldBaseUrl) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: { ...settings.ai.media, higgsfieldBaseUrl },
                      },
                    })
                  }
                />
                <SelectField
                  label="Higgsfield duration"
                  value={String(settings.ai.media.higgsfieldDuration)}
                  onChange={(higgsfieldDuration) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: {
                          ...settings.ai.media,
                          higgsfieldDuration: Number(higgsfieldDuration) === 10 ? 10 : 5,
                        },
                      },
                    })
                  }
                  options={[
                    ["5", "5 seconds"],
                    ["10", "10 seconds"],
                  ]}
                />
                <SelectField
                  label="Higgsfield resolution"
                  value={settings.ai.media.higgsfieldResolution}
                  onChange={(higgsfieldResolution) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: {
                          ...settings.ai.media,
                          higgsfieldResolution: higgsfieldResolution as KexportSettings["ai"]["media"]["higgsfieldResolution"],
                        },
                      },
                    })
                  }
                  options={[
                    ["480p", "480p"],
                    ["720p", "720p"],
                    ["1080p", "1080p"],
                  ]}
                />
                <TextField
                  label="ElevenLabs voice ID"
                  value={settings.ai.media.elevenLabsVoiceId}
                  onChange={(elevenLabsVoiceId) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: { ...settings.ai.media, elevenLabsVoiceId },
                      },
                    })
                  }
                />
                <TextField
                  label="ElevenLabs model"
                  value={settings.ai.media.elevenLabsModel}
                  onChange={(elevenLabsModel) =>
                    update({
                      ai: {
                        ...settings.ai,
                        media: { ...settings.ai.media, elevenLabsModel },
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="glass-card p-5">
        <SectionTitle icon={Shield} title="보안 및 정책" desc="JWT 인증, URL 안전성, 사용자 최종 검수 책임을 기준으로 운영합니다." />
        <p className="mt-3 text-sm text-gray-500">
          일반 설정은 브라우저 LocalStorage에 저장됩니다. OpenAI, Gemini, Higgsfield, ElevenLabs API 키는 현재 컴퓨터의 브라우저에 암호화된 HttpOnly 쿠키로만 저장되며, 프로젝트 DB나 다른 사용자 계정으로 복사하지 않습니다. 여러 사람이 쓰는 공용 PC에서는 작업 후 키를 삭제하세요.
        </p>
      </section>

      {saved && (
        <div className="fixed bottom-5 right-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl">
          설정이 저장되어 다음 생성 작업에 반영됩니다.
        </div>
      )}
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{desc}</p>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm text-gray-400">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  rows = 4,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm text-gray-400">
      {label}
      <textarea
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full resize-y rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm leading-5 text-gray-200 outline-none focus:border-brand-500/40"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm text-gray-400">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[][] | readonly (readonly [string, string])[];
}) {
  return (
    <label className="block text-sm text-gray-400">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue} className="bg-surface-100">
            {labelText}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-surface-100/30 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/40"
    >
      <span>{label}</span>
      <span
        className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
          checked ? "bg-brand-500" : "bg-surface-300"
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-100/30 px-3 py-2">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-gray-200">{value}</p>
    </div>
  );
}
