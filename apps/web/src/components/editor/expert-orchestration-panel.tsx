"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { clsx } from "clsx";
import {
  EXPERT_ROLES,
  type ExpertOrchestrationPlan,
  type ExpertRoleId,
} from "@/lib/expert-orchestration";

interface ExpertOrchestrationPanelProps {
  plan: ExpertOrchestrationPlan;
}

const STATUS_LABEL = {
  ready: "준비",
  pending: "점검",
  blocked: "보강",
};

const STATUS_CLASS = {
  ready: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  blocked: "border-red-500/30 bg-red-500/10 text-red-300",
};

const roleLabel = new Map<ExpertRoleId, string>(
  EXPERT_ROLES.map((role) => [role.id, role.name])
);

export function ExpertOrchestrationPanel({ plan }: ExpertOrchestrationPanelProps) {
  const verdict =
    plan.qualityChecklist.verdict === "ready"
      ? "출시 가능"
      : plan.qualityChecklist.verdict === "revise"
      ? "수정 권장"
      : "출시 보류";

  return (
    <div className="glass-card p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-400" />
          <h3 className="text-sm font-semibold text-white">전문가 오케스트레이션</h3>
        </div>
        <span className="rounded-lg border border-brand-500/30 bg-brand-500/10 px-2 py-1 text-xs font-semibold text-brand-300">
          {plan.qualityChecklist.totalScore}/100
        </span>
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-surface-100/30 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-gray-400">품질 판정</span>
          <span
            className={clsx(
              "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
              plan.qualityChecklist.verdict === "ready"
                ? STATUS_CLASS.ready
                : plan.qualityChecklist.verdict === "revise"
                ? STATUS_CLASS.pending
                : STATUS_CLASS.blocked
            )}
          >
            {verdict}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-gray-400">
          {plan.marketBrief.market} 시장, {plan.context.language} 콘텐츠 기준으로
          시장성, 카피, 디자인, 규제, 게시 준비도를 함께 평가했습니다.
        </p>
      </div>

      <div className="mt-4 space-y-2">
        {plan.experts.map((expert) => (
          <div
            key={expert.role}
            className="rounded-xl border border-white/[0.06] bg-surface-100/20 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-200">
                {roleLabel.get(expert.role) || expert.role}
              </span>
              <span
                className={clsx(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                  STATUS_CLASS[expert.status]
                )}
              >
                {STATUS_LABEL[expert.status]}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-gray-500">
              {expert.deliverables.slice(0, 2).join(" · ")}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-2">
        {plan.qualityChecklist.items.slice(0, 4).map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-surface-100/20 p-3"
          >
            {item.status === "pass" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : item.status === "watch" ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-200">{item.label}</span>
                <span className="text-[11px] text-gray-500">{item.score}</span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{item.note}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.06] bg-surface-100/20 p-3">
        <div className="mb-2 flex items-center gap-2">
          <Users className="h-4 w-4 text-purple-400" />
          <span className="text-xs font-semibold text-gray-200">대상 고객</span>
        </div>
        <ul className="space-y-1 text-xs leading-relaxed text-gray-500">
          {plan.audienceFit.segments.slice(0, 3).map((segment) => (
            <li key={segment}>{segment}</li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-white/[0.06] bg-surface-100/20 p-3">
        <div className="mb-2 flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-brand-400" />
          <span className="text-xs font-semibold text-gray-200">다음 작업</span>
        </div>
        <ul className="space-y-1 text-xs leading-relaxed text-gray-500">
          {plan.actionItems.slice(0, 3).map((item) => (
            <li key={`${item.owner}-${item.task}`}>{item.task}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
