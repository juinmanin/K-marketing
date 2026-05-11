"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Globe2,
  Image as ImageIcon,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  operationSteps,
  targetMarketPlaybooks,
  totalServiceMetrics,
  totalServiceModules,
} from "@/lib/kexport-total-service";

const moduleIcons = {
  "market-intake": ClipboardCheck,
  "detail-page": ImageIcon,
  social: Share2,
  documents: FileText,
  operations: Truck,
  quality: ShieldCheck,
};

const statusLabel = {
  active: "구축됨",
  ready: "운영 화면",
  next: "고도화 예정",
};

const statusClass = {
  active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  ready: "border-brand-400/20 bg-brand-400/10 text-brand-300",
  next: "border-amber-400/20 bg-amber-400/10 text-amber-300",
};

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-surface-50">
        <div className="grid gap-0 lg:grid-cols-[1.15fr_.85fr]">
          <div className="p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              한국 수출기업을 위한 AI 무역 마케팅 운영실
            </div>
            <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              상세페이지, SNS, 바이어 제안, 무역서류까지 한 흐름으로 만드는 KExport
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-400">
              제품 자료와 URL을 넣으면 국가별 상세페이지와 SNS 게시물, 이미지 배너,
              바이어용 신뢰정보, 수출 운영 체크리스트까지 이어지는 토탈 워크플로우로 정리합니다.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/project/new/input"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-400"
              >
                <Plus className="h-4 w-4" />
                새 수출 프로젝트 시작
              </Link>
              <Link
                href="/outputs"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-400/30 bg-brand-500/10 px-4 py-2.5 text-sm font-semibold text-brand-100 transition hover:bg-brand-500/20"
              >
                결과물 한눈에 보기
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/export-operations"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-4 py-2.5 text-sm font-semibold text-gray-200 transition hover:bg-surface-200"
              >
                운영 흐름 보기
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="border-t border-white/[0.06] bg-surface-100/40 p-6 lg:border-l lg:border-t-0">
            <div className="grid grid-cols-2 gap-3">
              {totalServiceMetrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-white/[0.06] bg-surface-50/70 p-4"
                >
                  <p className="text-2xl font-bold text-white">{metric.value}</p>
                  <p className="mt-1 text-xs font-semibold text-gray-300">{metric.label}</p>
                  <p className="mt-2 text-[11px] leading-5 text-gray-500">{metric.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {totalServiceModules.map((item) => {
          const Icon = moduleIcons[item.id as keyof typeof moduleIcons] || Package;
          return (
            <Link
              key={item.id}
              href={item.href}
              className="group rounded-2xl border border-white/[0.06] bg-surface-50 p-5 transition hover:border-brand-400/30 hover:bg-surface-100/70"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-300">
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClass[item.status]}`}>
                  {statusLabel[item.status]}
                </span>
              </div>
              <h2 className="mt-4 text-base font-semibold text-white group-hover:text-brand-300">
                {item.title}
              </h2>
              <p className="mt-2 min-h-[48px] text-sm leading-6 text-gray-500">
                {item.subtitle}
              </p>
              <div className="mt-4 space-y-2">
                {item.deliverables.map((deliverable) => (
                  <div key={deliverable} className="flex items-center gap-2 text-xs text-gray-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                    {deliverable}
                  </div>
                ))}
              </div>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_.9fr]">
        <div className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-brand-300" />
            <h2 className="text-lg font-semibold text-white">국가별 현지화 플레이북</h2>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {targetMarketPlaybooks.map((market) => (
              <div key={market.market} className="rounded-xl border border-white/[0.06] bg-surface-100/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-white">{market.market}</h3>
                  <span className="rounded-full bg-brand-500/10 px-2 py-1 text-[11px] text-brand-300">
                    {market.language}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-gray-400">{market.tone}</p>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                  우선 채널
                </p>
                <p className="mt-1 text-xs leading-5 text-gray-400">
                  {market.priorityChannels.join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-emerald-300" />
            <h2 className="text-lg font-semibold text-white">토탈 서비스 운영 순서</h2>
          </div>
          <div className="mt-4 space-y-3">
            {operationSteps.map((step, index) => (
              <div key={step.title} className="flex gap-3 rounded-xl border border-white/[0.06] bg-surface-100/40 p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-xs font-bold text-brand-300">
                  {index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                    <span className="text-[11px] text-gray-500">{step.owner}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    {step.outputs.join(" · ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
