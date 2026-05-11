"use client";

import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Globe2,
  MessageSquareReply,
  PackageCheck,
  Save,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  DEFAULT_RESULT_PROJECT_ID,
  getActiveResultProjectId,
  getResultProjectOptions,
  readProjectOperations,
  saveProjectOperations,
  setActiveResultProjectId,
  type OperationItem,
  type ResultProjectOption,
} from "@/lib/project-results";
import { buildOperationItemsForProject } from "@/lib/export-workflow-templates";
import { getProjectInput } from "@/lib/project-workspace";
import { getKexportSettings } from "@/lib/settings";

const DEFAULT_ITEMS: OperationItem[] = [
  {
    title: "제품/경쟁사 소스 수집",
    owner: "브랜드 담당자",
    status: "doing",
    due: "이번 주",
    memo: "제품 URL, 경쟁사 URL, 원본 이미지, 인증/스펙 자료를 정리합니다.",
  },
  {
    title: "국가별 콘텐츠 검수",
    owner: "마케팅 담당자",
    status: "todo",
    due: "콘텐츠 생성 후",
    memo: "선택 국가 언어만 노출되는지, 광고 표현과 문화적 톤이 맞는지 확인합니다.",
  },
  {
    title: "SNS 게시 일정 확정",
    owner: "SNS 담당자",
    status: "todo",
    due: "게시 2일 전",
    memo: "설정된 7개 SNS 중 실제 운영 채널별 업로드 시간과 소재를 확정합니다.",
  },
  {
    title: "바이어 제안/견적 준비",
    owner: "무역 담당자",
    status: "todo",
    due: "문의 발생 시",
    memo: "Quotation, PI, MOQ, 납기, OEM/ODM 가능 범위를 최신 정보로 맞춥니다.",
  },
  {
    title: "출하 전 서류 점검",
    owner: "수출 운영 담당자",
    status: "todo",
    due: "출하 전",
    memo: "CI, Packing List, 원산지, 라벨, 인증서, 시험성적서를 확인합니다.",
  },
];

const STATUS_LABELS = {
  todo: "대기",
  doing: "진행",
  done: "완료",
};

const STATUS_CLASS = {
  todo: "bg-surface-100/70 text-gray-300",
  doing: "bg-amber-500/10 text-amber-300",
  done: "bg-emerald-500/10 text-emerald-300",
};

export default function ExportOperationsPage() {
  const [projectId, setProjectId] = useState(DEFAULT_RESULT_PROJECT_ID);
  const [projectOptions, setProjectOptions] = useState<ResultProjectOption[]>([]);
  const [items, setItems] = useState<OperationItem[]>(DEFAULT_ITEMS);
  const [saved, setSaved] = useState(false);

  const buildGeneratedItems = (nextProjectId = projectId) => {
    const settings = getKexportSettings();
    return buildOperationItemsForProject(getProjectInput(nextProjectId, settings), settings);
  };

  useEffect(() => {
    const queryProjectId = new URLSearchParams(window.location.search).get("project");
    const initialProjectId = queryProjectId || getActiveResultProjectId();
    setProjectId(initialProjectId);
    setActiveResultProjectId(initialProjectId);
    setProjectOptions(getResultProjectOptions());
    const stored = readProjectOperations(initialProjectId);
    setItems(stored.length ? stored : buildGeneratedItems(initialProjectId));
  }, []);

  const updateItem = (index: number, patch: Partial<OperationItem>) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      )
    );
    setSaved(false);
  };

  const save = () => {
    saveProjectOperations(projectId, items);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const changeProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setActiveResultProjectId(nextProjectId);
    const stored = readProjectOperations(nextProjectId);
    setItems(stored.length ? stored : buildGeneratedItems(nextProjectId));
    const nextUrl = `${window.location.pathname}?project=${encodeURIComponent(nextProjectId)}`;
    window.history.replaceState(null, "", nextUrl);
  };

  const regenerateFromProject = () => {
    setItems(buildGeneratedItems(projectId));
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
          <Truck className="h-3.5 w-3.5" />
          수출 운영 편집창
        </div>
        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              콘텐츠 제작 이후의 게시, 제안, 서류, 출하 업무를 추적합니다
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">
              상세페이지 편집기가 아니라 수출 운영 보드입니다. 담당자, 상태, 마감, 메모를 직접 수정하고 저장합니다.
            </p>
          </div>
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
            onClick={save}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-400"
          >
            <Save className="h-4 w-4" />
            운영 보드 저장
          </button>
          <button
            type="button"
            onClick={regenerateFromProject}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/60 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-brand-400/40 hover:bg-brand-500/10"
          >
            프로젝트 자료로 자동 생성
          </button>
        </div>
        <p className="mt-4 rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3 text-sm text-gray-400">
          현재 수출운영 저장 위치:{" "}
          <span className="font-semibold text-white">
            {projectOptions.find((project) => project.id === projectId)?.name || projectId}
          </span>
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        {[
          { title: "소스 관리", icon: Globe2, detail: "URL, 이미지, 인증, 스펙" },
          { title: "콘텐츠 게시", icon: ClipboardCheck, detail: "상세페이지, SNS, 숏폼" },
          { title: "무역 서류", icon: FileText, detail: "견적, PI/CI, Packing List" },
          { title: "출하/후속", icon: PackageCheck, detail: "샘플, 배송, 바이어 대응" },
        ].map((board) => (
          <div key={board.title} className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-300">
              <board.icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">{board.title}</h2>
            <p className="mt-2 text-sm text-gray-500">{board.detail}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-brand-300" />
          <h2 className="text-lg font-semibold text-white">운영 업무 보드</h2>
        </div>
        <div className="mt-5 grid gap-4">
          {items.map((item, index) => (
            <article key={`${item.title}-${index}`} className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_150px_140px_120px]">
                <input
                  value={item.title}
                  onChange={(event) => updateItem(index, { title: event.target.value })}
                  className="rounded-xl border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-brand-400/50"
                />
                <input
                  value={item.owner}
                  onChange={(event) => updateItem(index, { owner: event.target.value })}
                  className="rounded-xl border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-400/50"
                />
                <input
                  value={item.due}
                  onChange={(event) => updateItem(index, { due: event.target.value })}
                  className="rounded-xl border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-400/50"
                />
                <select
                  value={item.status}
                  onChange={(event) =>
                    updateItem(index, { status: event.target.value as OperationItem["status"] })
                  }
                  className={`rounded-xl border border-white/[0.06] px-3 py-2 text-sm font-semibold outline-none ${STATUS_CLASS[item.status]}`}
                >
                  <option value="todo">대기</option>
                  <option value="doing">진행</option>
                  <option value="done">완료</option>
                </select>
              </div>
              <textarea
                value={item.memo}
                rows={3}
                onChange={(event) => updateItem(index, { memo: event.target.value })}
                className="mt-3 w-full resize-y rounded-xl border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm leading-6 text-gray-200 outline-none focus:border-brand-400/50"
              />
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                현재 상태: {STATUS_LABELS[item.status]}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-300" />
            <h2 className="text-lg font-semibold text-white">출고 전 품질 기준</h2>
          </div>
          <div className="mt-4 space-y-2">
            {[
              "경쟁사 이미지는 분석 참고로만 분리하고 본문에는 자사/생성 이미지만 사용",
              "최종 출력에는 선택 국가 언어만 노출",
              "허위 효능, 과장 표현, 규제 리스크 문구를 게시 전 점검",
              "상세페이지, SNS, 문서가 같은 제품 정보와 신뢰 요소를 참조",
            ].map((check) => (
              <div key={check} className="flex items-start gap-2 rounded-lg bg-surface-100/40 p-3 text-xs leading-5 text-gray-400">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                {check}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <div className="flex items-center gap-2">
            <MessageSquareReply className="h-5 w-5 text-amber-300" />
            <h2 className="text-lg font-semibold text-white">후속 응대 메모</h2>
          </div>
          <textarea
            rows={10}
            placeholder="바이어 문의, 샘플 발송, 수정 요청, 다음 액션을 기록하세요."
            className="mt-4 w-full resize-y rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm leading-6 text-gray-100 outline-none focus:border-brand-400/50"
          />
        </div>
      </section>

      {saved && (
        <div className="fixed bottom-5 right-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl">
          수출 운영 보드가 저장되었습니다.
        </div>
      )}
    </div>
  );
}
