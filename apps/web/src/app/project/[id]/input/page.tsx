"use client";

import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileImage,
  FileText,
  Images,
  Link as LinkIcon,
  PackageCheck,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type {
  ComponentType,
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import {
  createDefaultProjectBrief,
  createEmptyProjectTrustInfo,
  getProjectInput,
  saveProjectInput,
  type ImageTaskMode,
  type ProjectBrief,
  type ProjectTrustInfo,
  type StoredFileInput,
  type StoredProductLink,
} from "@/lib/project-workspace";
import {
  DEFAULT_SETTINGS,
  getKexportSettings,
  type KexportSettings,
} from "@/lib/settings";

const FILE_ICONS = {
  image: FileImage,
  pdf: FileText,
  doc: FileText,
};

const IMAGE_MODE_OPTIONS: Array<{ value: ImageTaskMode; label: string }> = [
  { value: "analysis-only", label: "기존 이미지 분석만" },
  { value: "copy-only", label: "이미지용 카피/배너 문구 작성" },
  { value: "prompt-only", label: "이미지 재구성용 프롬프트 작성" },
  { value: "generate-banner", label: "새 배너 이미지 생성까지 포함" },
];

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function getFileType(file: File): StoredFileInput["type"] {
  if (file.type.startsWith("image/")) return "image";
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return "pdf";
  }
  return "doc";
}

function isAcceptedFile(file: File) {
  const name = file.name.toLowerCase();
  return (
    ACCEPTED_TYPES.includes(file.type) ||
    name.endsWith(".pdf") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".doc") ||
    name.endsWith(".docx")
  );
}

function readImagePreviewUrl(file: File) {
  return new Promise<string | undefined>((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(undefined);
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => resolve(reader.result as string);
      image.onload = () => {
        const maxSide = 1600;
        const scale = Math.min(
          1,
          maxSide / Math.max(image.naturalWidth, image.naturalHeight, 1)
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          resolve(reader.result as string);
          return;
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function normalizeProductUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (!url.hostname.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
    </div>
  );
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-gray-300">{label}</span>
      {hint ? <span className="block text-[11px] text-gray-500">{hint}</span> : null}
    </label>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-4 py-2.5 text-sm text-gray-200 outline-none transition-all placeholder:text-gray-600 focus:border-brand-500/40 focus:ring-1 focus:ring-brand-500/20",
        props.className
      )}
    />
  );
}

function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={clsx(
        "min-h-[108px] w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-4 py-3 text-sm text-gray-200 outline-none transition-all placeholder:text-gray-600 focus:border-brand-500/40 focus:ring-1 focus:ring-brand-500/20",
        props.className
      )}
    />
  );
}

function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={clsx(
        "w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-4 py-2.5 text-sm text-gray-200 outline-none transition-all focus:border-brand-500/40 focus:ring-1 focus:ring-brand-500/20",
        props.className
      )}
    />
  );
}

export default function InputPage() {
  const params = useParams();
  const projectId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<StoredFileInput[]>([]);
  const [links, setLinks] = useState<StoredProductLink[]>([]);
  const [brief, setBrief] = useState<ProjectBrief>(createDefaultProjectBrief());
  const [trust, setTrust] = useState<ProjectTrustInfo>(createEmptyProjectTrustInfo());
  const [productLinkValue, setProductLinkValue] = useState("");
  const [competitorLinkValue, setCompetitorLinkValue] = useState("");
  const [linkError, setLinkError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<KexportSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const nextSettings = getKexportSettings();
    setSettings(nextSettings);
    const saved = getProjectInput(projectId, nextSettings);
    setFiles(saved.files);
    setLinks(saved.links);
    setBrief(saved.brief);
    setTrust(saved.trust);
    setHydrated(true);
  }, [projectId]);

  useEffect(() => {
    if (!hydrated) return;
    saveProjectInput(projectId, { files, links, brief, trust });
  }, [brief, files, hydrated, links, projectId, trust]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFiles((current) =>
        current.map((file) => {
          if (file.status !== "uploading") return file;
          const nextProgress = Math.min(file.progress + 18, 100);
          return {
            ...file,
            progress: nextProgress,
            status: nextProgress >= 100 ? "done" : "uploading",
          };
        })
      );
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

  const addFiles = async (fileList: FileList | File[]) => {
    const selectedFiles = Array.from(fileList);
    if (selectedFiles.length === 0) return;
    const remainingSlots = Math.max(settings.inputPipeline.maxFiles - files.length, 0);
    if (remainingSlots === 0) return;

    const newFiles: StoredFileInput[] = await Promise.all(
      selectedFiles.slice(0, remainingSlots).map(async (file) => {
        const hasError = file.size > MAX_FILE_SIZE || !isAcceptedFile(file);
        const previewUrl =
          !hasError && file.type.startsWith("image/")
            ? await readImagePreviewUrl(file)
            : undefined;

        return {
          id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
          name: file.name,
          size: formatBytes(file.size),
          type: getFileType(file),
          status: hasError ? "error" : "uploading",
          progress: hasError ? 0 : 8,
          previewUrl,
          error:
            file.size > MAX_FILE_SIZE
              ? "50MB를 초과했습니다."
              : !isAcceptedFile(file)
                ? "지원하지 않는 파일 형식입니다."
                : undefined,
        };
      })
    );

    setFiles((current) => [...newFiles, ...current]);
  };

  const handleAddLink = (role: "product" | "competitor") => {
    const sourceValue = role === "product" ? productLinkValue : competitorLinkValue;
    if (links.length >= settings.inputPipeline.maxUrls) {
      setLinkError(`URL은 한 번에 최대 ${settings.inputPipeline.maxUrls}개까지 입력할 수 있습니다.`);
      return;
    }

    const url = normalizeProductUrl(sourceValue);
    if (!url) {
      setLinkError("올바른 URL을 입력해주세요. 예: https://example.com/product");
      return;
    }

    if (links.some((link) => link.url === url.href)) {
      setLinkError("이미 추가된 링크입니다.");
      return;
    }

    setLinks((current) => [
      {
        id: crypto.randomUUID(),
        url: url.href,
        host: url.hostname.replace(/^www\./, ""),
        role,
      },
      ...current,
    ]);
    setLinkError("");
    if (role === "product") {
      setProductLinkValue("");
      if (!brief.productName) {
        setBrief((current) => ({ ...current, productName: current.productName }));
      }
      return;
    }

    setCompetitorLinkValue("");
  };

  const handleRemoveFile = (id: string) => {
    setFiles((current) => current.filter((file) => file.id !== id));
  };

  const productLinks = links.filter((link) => (link.role || "product") === "product");
  const competitorLinks = links.filter((link) => link.role === "competitor");

  const readiness = [
    {
      label: "제품명",
      done: Boolean(brief.productName.trim()),
    },
    {
      label: "제품 URL 또는 자사 이미지",
      done: productLinks.length > 0 || files.some((file) => file.status === "done"),
    },
    {
      label: "핵심 스펙 및 특징",
      done: Boolean(brief.keySpecs.trim()),
    },
    {
      label: "차별점(USP)",
      done: Boolean(brief.usp.trim()),
    },
    {
      label: "타깃 고객",
      done: Boolean(brief.targetCustomer.trim()),
    },
  ];

  const hasReadyInput = readiness.every((item) => item.done);

  const renderLinkList = (items: StoredProductLink[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3 text-sm text-gray-500">
          {emptyText}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {items.map((link) => (
          <div key={link.id} className="glass-card flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10">
              <LinkIcon className="h-5 w-5 text-brand-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-200">{link.host}</p>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-1 truncate text-xs text-gray-500 hover:text-brand-300"
              >
                <span className="truncate">{link.url}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            <button
              type="button"
              onClick={() =>
                setLinks((current) => current.filter((item) => item.id !== link.id))
              }
              className="shrink-0 rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-surface-300/50 hover:text-gray-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setIsDragging(true);
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={clsx(
            "glass-card group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-300",
            isDragging
              ? "border-brand-500 bg-brand-500/5 shadow-glow-lg"
              : "border-white/[0.08] hover:border-brand-500/40 hover:bg-white/[0.01]"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,image/jpeg,image/png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-brand-500/[0.03] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

          <div
            className={clsx(
              "relative flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-300",
              isDragging
                ? "bg-brand-500/20 shadow-glow"
                : "bg-surface-200/50 group-hover:bg-brand-500/10"
            )}
          >
            <CloudUpload
              className={clsx(
                "h-8 w-8 transition-colors",
                isDragging ? "text-brand-400" : "text-gray-400 group-hover:text-brand-400"
              )}
            />
          </div>

          <div className="relative mt-5">
            <p className="text-lg font-semibold text-white">
              파일을 드래그하거나 <span className="text-brand-400">클릭하여 업로드</span>
            </p>
            <p className="mt-1.5 text-sm text-gray-400">
              제품 이미지, 인증서, 시험 성적서, 성분표, 카탈로그를 함께 올리면 더 정확한 상세페이지를 만들 수 있습니다.
            </p>
            <p className="mt-1 text-xs text-gray-500">PDF, JPG, PNG, DOCX (최대 50MB)</p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="relative mt-6 rounded-xl gradient-bg px-6 py-2.5 text-sm font-semibold text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110"
          >
            <Upload className="mr-2 inline-block h-4 w-4" />
            파일 선택
          </button>
        </div>

        <div className="glass-card p-5">
          <SectionHeader
            icon={PackageCheck}
            title="입력 준비도"
            description="필수 재료가 채워질수록 바이어용 메시지, 소비자용 카피, 배너 문구, 신뢰 정보가 더 정확해집니다."
          />

          <div className="space-y-2">
            {readiness.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3"
              >
                <span className="text-sm text-gray-300">{item.label}</span>
                {item.done ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    준비됨
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                    <AlertCircle className="h-4 w-4" />
                    필요
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-brand-500/20 bg-brand-500/6 p-4 text-xs text-gray-300">
            현재 설정 기본값: {settings.projectDefaults.countryName} / {settings.projectDefaults.contentLanguage} /{" "}
            {settings.projectDefaults.subcategories?.[0] || settings.projectDefaults.categoryName}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="glass-card p-5">
          <SectionHeader
            icon={LinkIcon}
            title="제품 URL / 경쟁사 URL"
            description="자사 제품과 경쟁사 페이지를 분리해서 넣으면, 시장 분석과 벤치마킹 포인트가 더 실무적으로 나옵니다."
          />

          <div className="space-y-5">
            <div className="space-y-2">
              <FieldLabel label="제품 URL" hint="상세페이지, 쇼핑몰, 제조사 페이지 등 자사 제품 기준 링크" />
              <div className="flex flex-col gap-2 sm:flex-row">
                <TextInput
                  type="url"
                  value={productLinkValue}
                  onChange={(e) => {
                    setProductLinkValue(e.target.value);
                    setLinkError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddLink("product");
                  }}
                  placeholder="https://example.com/product"
                />
                <button
                  type="button"
                  onClick={() => handleAddLink("product")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2.5 text-sm font-semibold text-brand-300 transition-colors hover:bg-brand-500/20"
                >
                  <Plus className="h-4 w-4" />
                  제품 링크 추가
                </button>
              </div>
              {renderLinkList(productLinks, "아직 제품 URL이 없습니다. 제품 페이지나 쇼핑몰 링크를 먼저 넣어주세요.")}
            </div>

            <div className="space-y-2">
              <FieldLabel label="경쟁사 URL" hint="경쟁사 제품 또는 유사 카테고리 페이지" />
              <div className="flex flex-col gap-2 sm:flex-row">
                <TextInput
                  type="url"
                  value={competitorLinkValue}
                  onChange={(e) => {
                    setCompetitorLinkValue(e.target.value);
                    setLinkError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddLink("competitor");
                  }}
                  placeholder="https://competitor.com/product"
                />
                <button
                  type="button"
                  onClick={() => handleAddLink("competitor")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/60 px-4 py-2.5 text-sm font-semibold text-gray-200 transition-colors hover:bg-surface-200/60"
                >
                  <Plus className="h-4 w-4" />
                  경쟁사 링크 추가
                </button>
              </div>
              {renderLinkList(
                competitorLinks,
                "경쟁사 URL이 없어도 생성은 가능하지만, 벤치마킹 포인트는 더 일반적인 시장 전략 중심으로 설계됩니다."
              )}
            </div>

            {linkError ? <p className="text-xs text-red-400">{linkError}</p> : null}
          </div>
        </section>

        <section className="glass-card p-5">
          <SectionHeader
            icon={ShieldCheck}
            title="프로젝트 브리프"
            description="이 화면에서 받은 정보가 경쟁사 분석, 바이어용 메시지, 소비자용 상세페이지 카피, 메타 설명, 배너 지시문까지 모두 연결됩니다."
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="제품명" />
              <TextInput
                value={brief.productName}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, productName: e.target.value }))
                }
                placeholder="예: INCELLSHOP Cleansing Powder Wash"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel label="제품 카테고리" />
              <TextInput
                value={brief.productCategory}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, productCategory: e.target.value }))
                }
                placeholder="예: 화장품 / 클렌징"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel label="수출 대상 국가/권역" />
              <TextInput
                value={brief.targetMarket}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, targetMarket: e.target.value }))
                }
                placeholder="예: 일본 / 말레이시아 / 북미"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel label="타깃 고객" />
              <TextInput
                value={brief.targetCustomer}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, targetCustomer: e.target.value }))
                }
                placeholder="예: 민감성 피부 소비자, 수입 바이어, 유통사"
              />
            </div>

            <div className="space-y-2">
              <FieldLabel label="원하는 언어" />
              <TextInput
                value={brief.desiredLanguage}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, desiredLanguage: e.target.value }))
                }
                placeholder="예: 日本語 / Bahasa Melayu / English"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="원하는 콘텐츠 형식" hint="예: 상세페이지 + 바이어 제안용 카피 + SNS 배너" />
              <TextInput
                value={brief.contentFormat}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, contentFormat: e.target.value }))
                }
                placeholder="예: 수출용 상세페이지 + 바이어 제안용 카피"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="핵심 스펙 및 특징" hint="줄바꿈으로 구분하면 섹션별 베네핏으로 나누기 좋습니다." />
              <TextArea
                value={brief.keySpecs}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, keySpecs: e.target.value }))
                }
                placeholder={"예:\n- 약산성 파우더 워시\n- 자극감이 적은 데일리 사용감\n- 위생적인 휴대 패키지"}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="차별점(USP)" hint="경쟁사 대비 무엇이 더 설득력 있는지 적어주세요." />
              <TextArea
                value={brief.usp}
                onChange={(e) =>
                  setBrief((current) => ({ ...current, usp: e.target.value }))
                }
                placeholder={"예:\n- 물 없이도 간편하게 사용하는 파우더 타입\n- 일본 시장 기준으로 부담 없는 프리미엄 무드\n- OEM/ODM 확장 가능"}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="반드시 포함할 신뢰 요소" hint="문구에 꼭 들어가야 하는 인증·근거·거래 포인트" />
              <TextArea
                value={brief.requiredTrustElements}
                onChange={(e) =>
                  setBrief((current) => ({
                    ...current,
                    requiredTrustElements: e.target.value,
                  }))
                }
                placeholder={"예:\n- FDA 등록\n- HACCP / CE\n- MOQ 500개\n- OEM/ODM 가능"}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <FieldLabel label="이미지 작업 방식" />
              <SelectInput
                value={brief.imageTaskMode}
                onChange={(e) =>
                  setBrief((current) => ({
                    ...current,
                    imageTaskMode: e.target.value as ImageTaskMode,
                  }))
                }
              >
                {IMAGE_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>
        </section>
      </div>

      <section className="glass-card p-5">
        <SectionHeader
          icon={ShieldCheck}
          title="신뢰 정보 / 거래 조건"
          description="원산지, 인증, MOQ, 납기, OEM/ODM, 패키징, 수출 이력 같은 정보는 바이어 설득 섹션과 신뢰 정보 섹션에 직접 들어갑니다."
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[
            ["원산지", "origin", "예: 대한민국"],
            ["제조국", "manufactureCountry", "예: 한국"],
            ["인증", "certifications", "예: FDA 등록, CE, HACCP"],
            ["시험 성적 / 검증 자료", "testReports", "예: 피부 저자극 시험 완료"],
            ["특허", "patents", "예: 특허 등록 제10-XXXX"],
            ["MOQ", "moq", "예: 500개 / 1,000세트"],
            ["납기", "leadTime", "예: 샘플 7일 / 양산 30일"],
            ["OEM/ODM", "oemOdm", "예: OEM 가능 / ODM 협의 가능"],
            ["패키징", "packaging", "예: 일본 수출용 라벨 대응 가능"],
            ["수출 이력", "exportHistory", "예: 일본, 싱가포르, 말레이시아 수출 경험"],
          ].map(([label, key, placeholder]) => (
            <div key={key} className="space-y-2">
              <FieldLabel label={label} />
              <TextArea
                className="min-h-[86px]"
                value={trust[key as keyof ProjectTrustInfo]}
                onChange={(e) =>
                  setTrust((current) => ({
                    ...current,
                    [key]: e.target.value,
                  }))
                }
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card p-5">
        <SectionHeader
          icon={Images}
          title="업로드 파일"
          description="이미지·문서가 올라오면 이미지 적용 카피 제안, 신뢰 정보 문구, 배너 지시문 작성에 함께 사용합니다."
        />

        {files.length > 0 ? (
          <div className="space-y-2">
            {files.map((file, index) => {
              const FileIcon = FILE_ICONS[file.type];
              return (
                <div
                  key={file.id}
                  className="glass-card flex items-center gap-4 p-4 animate-slide-up"
                  style={{ animationDelay: `${index * 60}ms`, animationFillMode: "both" }}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-200/50">
                    <FileIcon className="h-5 w-5 text-gray-400" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-200">{file.name}</p>
                    <p className="text-xs text-gray-500">{file.error || file.size}</p>

                    {file.status === "uploading" && (
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-300">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-500"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    {file.status === "done" && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    )}
                    {file.status === "uploading" && (
                      <span className="text-xs font-medium text-brand-400">{file.progress}%</span>
                    )}
                    {file.status === "error" && (
                      <AlertCircle className="h-5 w-5 text-red-400" />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file.id)}
                    className="shrink-0 rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-surface-300/50 hover:text-gray-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3 text-sm text-gray-500">
            아직 업로드된 파일이 없습니다. 제품컷, 패키지컷, 인증서, 시험 자료를 올리면 더 설득력 있는 상세페이지 구조를 만들 수 있습니다.
          </div>
        )}
      </section>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-surface-100/50 px-5 py-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">다음 단계에서 생성되는 결과</p>
          <p className="mt-1 text-xs text-gray-500">
            경쟁사/시장 분석, 벤치마킹 포인트, 추천 페이지 구조, 바이어용 세일즈 포인트, 소비자용 상세페이지 카피, 배너 문구, 이미지 지시문, 신뢰 정보 문구
          </p>
        </div>

        <Link
          href={`/project/${projectId}/generate`}
          aria-disabled={!hasReadyInput}
          className={clsx(
            "flex shrink-0 items-center gap-2 rounded-xl px-8 py-3 text-sm font-semibold text-white shadow-glow transition-all",
            hasReadyInput
              ? "gradient-bg hover:shadow-glow-lg hover:brightness-110"
              : "pointer-events-none bg-surface-300 text-gray-500 shadow-none"
          )}
        >
          <Sparkles className="h-4 w-4" />
          AI 콘텐츠 생성 시작
        </Link>
      </div>
    </div>
  );
}
