"use client";

import type { ComponentType } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Globe,
  Hash,
  Image,
  Link as LinkIcon,
  Loader2,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { clsx } from "clsx";
import {
  buildGeneratedHtml,
  buildKoreanDraftHtml,
  createDefaultProjectBrief,
  createEmptyProjectTrustInfo,
  getProjectInput,
  saveGeneratedHtml,
  saveKoreanDraftHtml,
  saveProjectExtracts,
  type LinkExtract,
  type ProjectInputState,
} from "@/lib/project-workspace";
import { getKexportSettings } from "@/lib/settings";

interface GenStep {
  id: string;
  label: string;
  desc: string;
  icon: ComponentType<{ className?: string }>;
  status: "pending" | "active" | "done";
  progress: number;
}

const STEP_TEMPLATES = [
  {
    id: "analyze",
    label: "제품/경쟁사 소스 분석",
    desc: "제품 URL, 경쟁사 URL, 업로드 파일에서 제목·설명·이미지 후보를 정리합니다.",
    icon: FileText,
  },
  {
    id: "strategy",
    label: "시장 전략 및 메시지 설계",
    desc: "바이어용 메시지와 소비자용 메시지를 분리하고, 국가별 구조를 설계합니다.",
    icon: Globe,
  },
  {
    id: "draft",
    label: "한글 전략 초안 생성",
    desc: "경쟁사 분석, 페이지 구조, 바이어 포인트, 배너 문구, 신뢰 정보를 포함한 한글 초안을 만듭니다.",
    icon: Sparkles,
  },
  {
    id: "localized",
    label: "현지 언어 상세페이지 변환",
    desc: "한글 초안을 바탕으로 최종 현지 언어 페이지와 편집 가능한 레이아웃을 만듭니다.",
    icon: Image,
  },
  {
    id: "image-pack",
    label: "이미지/배너 적용안 구성",
    desc: "업로드 이미지별 적용 카피, 배치 방향, 재구성용 프롬프트까지 편집기에 연결합니다.",
    icon: Hash,
  },
] as const;

function initialSteps(): GenStep[] {
  return STEP_TEMPLATES.map((step) => ({
    ...step,
    status: "pending",
    progress: 0,
  }));
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function fallbackExtracts(input: ProjectInputState): LinkExtract[] {
  return input.links.map((link) => ({
    url: link.url,
    host: link.host,
    title: `${link.host} product page`,
    description:
      "The page was added as a product source. Edit this generated section after reviewing the source link.",
    images: [],
    ok: false,
    role: link.role || "product",
  }));
}

async function extractLinks(input: ProjectInputState): Promise<LinkExtract[]> {
  if (input.links.length === 0) return [];

  try {
    const response = await fetch("/api/link-extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls: input.links.map((link) => link.url) }),
    });
    const payload = (await response.json()) as { data?: LinkExtract[] };
    return payload.data?.length
      ? payload.data.map((item, index) => ({
          ...item,
          role: input.links[index]?.role || "product",
        }))
      : fallbackExtracts(input);
  } catch {
    return fallbackExtracts(input);
  }
}

export default function GeneratePage() {
  const params = useParams();
  const projectId = params.id as string;
  const [steps, setSteps] = useState<GenStep[]>(() => initialSteps());
  const [input, setInput] = useState<ProjectInputState>({
    files: [],
    links: [],
    brief: createDefaultProjectBrief(),
    trust: createEmptyProjectTrustInfo(),
  });
  const [extracts, setExtracts] = useState<LinkExtract[]>([]);
  const [done, setDone] = useState(false);

  const overall = useMemo(
    () => Math.round(steps.reduce((sum, step) => sum + step.progress, 0) / steps.length),
    [steps]
  );
  const activeIndex = steps.findIndex((step) => step.status === "active");
  const completedCount = steps.filter((step) => step.status === "done").length;

  useEffect(() => {
    let cancelled = false;

    const updateStep = (stepIndex: number, patch: Partial<GenStep>) => {
      if (cancelled) return;
      setSteps((current) =>
        current.map((step, index) =>
          index === stepIndex ? { ...step, ...patch } : step
        )
      );
    };

    const runStep = async (stepIndex: number, work?: () => Promise<void>) => {
      updateStep(stepIndex, { status: "active", progress: 12 });
      for (const progress of [28, 46, 63, 78, 92]) {
        await sleep(220);
        updateStep(stepIndex, { progress });
      }
      if (work) await work();
      updateStep(stepIndex, { status: "done", progress: 100 });
    };

    const run = async () => {
      const settings = getKexportSettings();
      const savedInput = getProjectInput(projectId, settings);
      if (cancelled) return;
      setInput(savedInput);

      let extracted: LinkExtract[] = [];

      await runStep(0, async () => {
        extracted = await extractLinks(savedInput);
        saveProjectExtracts(projectId, extracted);
        if (!cancelled) setExtracts(extracted);
      });
      await runStep(1);
      await runStep(2, async () => {
        const draftHtml = buildKoreanDraftHtml(
          projectId,
          savedInput,
          extracted,
          settings
        );
        saveKoreanDraftHtml(projectId, draftHtml);
      });
      await runStep(3, async () => {
        const draftHtml = buildKoreanDraftHtml(
          projectId,
          savedInput,
          extracted,
          settings
        );
        const html = buildGeneratedHtml(
          projectId,
          savedInput,
          extracted,
          settings,
          draftHtml
        );
        saveGeneratedHtml(projectId, html);
      });
      await runStep(4);

      if (!cancelled) setDone(true);
    };

    setSteps(initialSteps());
    setDone(false);
    run();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const productLinkCount = input.links.filter(
    (link) => (link.role || "product") === "product"
  ).length;
  const competitorLinkCount = input.links.filter(
    (link) => link.role === "competitor"
  ).length;

  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-fade-in">
      <div className="glass-card overflow-hidden p-8">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-500/[0.05] via-transparent to-purple-500/[0.05]" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/20 shadow-glow">
              {done ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              ) : (
                <Sparkles className="h-6 w-6 text-brand-400 animate-pulse" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {done ? "AI 콘텐츠 생성 완료" : "AI 콘텐츠 생성 중"}
              </h2>
              <p className="text-sm text-gray-400">
                {done
                  ? "경쟁사 분석, 바이어용 메시지, 소비자용 상세페이지 카피, 이미지 적용안이 편집기에 반영되었습니다."
                  : "수출용 상세페이지 구조와 현지화 문구를 함께 만들고 있습니다."}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-end justify-between">
              <span className="text-4xl font-bold gradient-text">{overall}%</span>
              <span className="text-sm text-gray-500">
                5단계 중 {Math.max(completedCount, activeIndex + 1)}단계
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-surface-300">
              <div
                className="relative h-full rounded-full bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400 transition-all duration-500"
                style={{ width: `${overall}%` }}
              >
                {!done && <div className="absolute inset-0 shimmer rounded-full" />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {(input.links.length > 0 || input.files.length > 0) && (
        <div className="glass-card flex items-center gap-3 p-4">
          <LinkIcon className="h-5 w-5 shrink-0 text-brand-400" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-200">
              입력 소스: 제품 링크 {productLinkCount}개, 경쟁사 링크 {competitorLinkCount}개, 파일 {input.files.length}개
            </p>
            <p className="truncate text-xs text-gray-500">
              {extracts.length > 0
                ? `${extracts.length}개 링크에서 메타 정보와 이미지 후보를 정리했습니다.`
                : "링크 분석과 시장 구조 설계를 준비하고 있습니다."}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {steps.map((step, i) => (
          <div
            key={step.id}
            className={clsx(
              "glass-card flex items-center gap-4 p-5 transition-all animate-slide-up",
              step.status === "active" && "border-brand-500/20 neon-glow"
            )}
            style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
          >
            <div
              className={clsx(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                step.status === "done" && "bg-emerald-500/15 text-emerald-400",
                step.status === "active" && "bg-brand-500/15 text-brand-400 shadow-glow",
                step.status === "pending" && "bg-surface-200/50 text-gray-500"
              )}
            >
              {step.status === "done" ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : step.status === "active" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <step.icon className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p
                  className={clsx(
                    "text-sm font-semibold",
                    step.status === "done" && "text-emerald-400",
                    step.status === "active" && "text-white",
                    step.status === "pending" && "text-gray-500"
                  )}
                >
                  {step.label}
                </p>
                {step.status === "active" && (
                  <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-medium text-brand-400">
                    진행 중
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-500">{step.desc}</p>
              {step.status === "active" && (
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-300">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${step.progress}%` }}
                  />
                </div>
              )}
            </div>

            <span
              className={clsx(
                "shrink-0 text-sm font-medium",
                step.status === "done" && "text-emerald-400",
                step.status === "active" && "text-brand-400",
                step.status === "pending" && "text-gray-600"
              )}
            >
              {step.progress}%
            </span>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Link
          href={`/project/${projectId}/editor`}
          className={clsx(
            "flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-medium transition-all",
            done
              ? "gradient-bg text-white shadow-glow hover:shadow-glow-lg hover:brightness-110"
              : "border border-white/[0.08] bg-surface-100/50 text-gray-300 hover:bg-surface-200/50 hover:text-white"
          )}
        >
          {done ? "편집기로 이동" : "생성 중에도 편집 가능"}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
