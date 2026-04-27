"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Gauge,
  Image as ImageIcon,
  PenLine,
  Save,
  Share2,
  Truck,
} from "lucide-react";
import { getGeneratedHtml, getProjectInput } from "@/lib/project-workspace";
import { buildOperationItemsForProject, buildTradeDocumentsForProject } from "@/lib/export-workflow-templates";
import { getKexportSettings } from "@/lib/settings";
import {
  DEFAULT_RESULT_PROJECT_ID,
  getActiveResultProjectId,
  getResultProjectOptions,
  readProjectOperations,
  readProjectSocialDrafts,
  readProjectTradeDocuments,
  saveProjectOperations,
  saveProjectSocialDrafts,
  saveProjectTradeDocuments,
  setActiveResultProjectId,
  type OperationItem,
  type ResultProjectOption,
  type SocialDraft,
  type TradeDocument,
} from "@/lib/project-results";

const emptySocial: Record<string, SocialDraft> = {};
const emptyTrade: TradeDocument[] = [];
const emptyOperations: OperationItem[] = [];

type QualityCheck = {
  area: string;
  label: string;
  ok: boolean;
  detail: string;
};

function plainTextFromHtml(html: string) {
  if (typeof DOMParser === "undefined" || !html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "kexport-output"
  );
}

function downloadText(filename: string, content: string, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: string) {
  return `"${String(value || "").replace(/"/g, '""')}"`;
}

function socialToCsv(drafts: Record<string, SocialDraft>) {
  const rows = [["platform", "hook", "caption", "hashtags", "visual_prompt", "schedule"]];
  Object.entries(drafts).forEach(([platform, draft]) => {
    rows.push([
      platform,
      draft.hook,
      draft.caption,
      draft.hashtags,
      draft.visualPrompt,
      draft.schedule,
    ]);
  });
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function tradeToMarkdown(documents: TradeDocument[]) {
  return documents
    .map((doc) =>
      [
        `# ${doc.title}`,
        "",
        `> 목적: ${doc.purpose}`,
        "",
        doc.body,
        "",
        "## 체크리스트",
        ...doc.checklist.map((item) => `- [ ] ${item}`),
      ].join("\n")
    )
    .join("\n\n---\n\n");
}

function operationsToCsv(items: OperationItem[]) {
  const rows = [["title", "owner", "status", "due", "memo"]];
  items.forEach((item) => rows.push([item.title, item.owner, item.status, item.due, item.memo]));
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function inspectDetailHtml(html: string) {
  if (typeof DOMParser === "undefined" || !html) {
    return { h1: 0, h2: 0, h3: 0, images: 0, brokenImages: 0, cta: false, leakedStrategy: false };
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const images = Array.from(doc.querySelectorAll("img"));
  const text = (doc.body.textContent || "").replace(/\s+/g, " ");

  return {
    h1: doc.querySelectorAll("h1").length,
    h2: doc.querySelectorAll("h2").length,
    h3: doc.querySelectorAll("h3").length,
    images: images.length,
    brokenImages: images.filter((image) => !image.getAttribute("src")).length,
    cta: /문의|구매|상담|견적|request|quote|contact|buy|shop|download/i.test(text),
    leakedStrategy: /Localized Market Strategy|Content language|Promotional tone|Currency:|what content will/i.test(text),
  };
}

function buildQualityChecks(
  detailHtml: string,
  detailText: string,
  socialDrafts: Record<string, SocialDraft>,
  tradeDocs: TradeDocument[],
  operations: OperationItem[]
): QualityCheck[] {
  const detail = inspectDetailHtml(detailHtml);
  const socialEntries = Object.entries(socialDrafts);
  const tradeBody = tradeDocs.map((doc) => `${doc.title}\n${doc.body}`).join("\n");
  const operationsReady = operations.filter((item) => item.owner && item.due && item.memo).length;

  return [
    {
      area: "상세페이지",
      label: "H1/H2 구조와 CTA",
      ok: detail.h1 >= 1 && detail.h2 >= 1 && detail.cta && !detail.leakedStrategy,
      detail: detailHtml
        ? `H1 ${detail.h1}개, H2 ${detail.h2}개, CTA ${detail.cta ? "있음" : "없음"}`
        : "아직 상세페이지 최종본이 없습니다.",
    },
    {
      area: "상세페이지",
      label: "이미지 중심 구성",
      ok: detail.images >= 1 && detail.brokenImages === 0,
      detail: `이미지 ${detail.images}개, 깨진 이미지 ${detail.brokenImages}개`,
    },
    {
      area: "SNS",
      label: "채널별 카피/프롬프트",
      ok:
        socialEntries.length >= 3 &&
        socialEntries.every(([, draft]) => draft.hook && draft.caption && draft.visualPrompt),
      detail: `${socialEntries.length}개 채널 저장, 훅/본문/시각 프롬프트 기준`,
    },
    {
      area: "SNS",
      label: "숏폼/릴스 세로 규격",
      ok: socialEntries
        .filter(([platform]) => /TikTok|Shorts|Reels|Instagram/i.test(platform))
        .every(([, draft]) => /9:16|4:5|vertical|세로|reels|shorts/i.test(draft.visualPrompt)),
      detail: "Meta/YouTube 기준처럼 모바일 세로·안전영역을 프롬프트에 반영해야 합니다.",
    },
    {
      area: "무역서류",
      label: "필수 선적 문서",
      ok: /invoice/i.test(tradeBody) && /packing/i.test(tradeBody) && /origin/i.test(tradeBody),
      detail: "Commercial/Pro forma Invoice, Packing List, Certificate of Origin 항목 확인",
    },
    {
      area: "무역서류",
      label: "거래 조건",
      ok: /MOQ|Incoterms|Lead time|Payment|납기|결제/i.test(tradeBody),
      detail: "바이어 확인에 필요한 MOQ, 납기, 결제, 인코텀즈 기준",
    },
    {
      area: "수출운영",
      label: "담당자/마감/상태",
      ok: operations.length >= 4 && operationsReady === operations.length,
      detail: `${operationsReady}/${operations.length}개 업무에 담당자·마감·메모 입력`,
    },
    {
      area: "수출운영",
      label: "실행 가능 상태",
      ok: operations.some((item) => item.status === "doing" || item.status === "done"),
      detail: "대기만 있는 보드보다 진행/완료 상태가 있어야 운영 자료로 쓸 수 있습니다.",
    },
  ];
}

export default function OutputsPage() {
  const [projectId, setProjectId] = useState(DEFAULT_RESULT_PROJECT_ID);
  const [projectOptions, setProjectOptions] = useState<ResultProjectOption[]>([]);
  const [detailHtml, setDetailHtml] = useState("");
  const [socialDrafts, setSocialDrafts] = useState<Record<string, SocialDraft>>(emptySocial);
  const [tradeDocs, setTradeDocs] = useState<TradeDocument[]>(emptyTrade);
  const [operations, setOperations] = useState<OperationItem[]>(emptyOperations);
  const [saved, setSaved] = useState(false);

  const loadOutputs = (nextProjectId = projectId) => {
    const settings = getKexportSettings();
    const input = getProjectInput(nextProjectId, settings);
    const savedTradeDocs = readProjectTradeDocuments(nextProjectId);
    const savedOperations = readProjectOperations(nextProjectId);
    const options = getResultProjectOptions();
    setProjectOptions(options);
    setDetailHtml(getGeneratedHtml(nextProjectId));
    setSocialDrafts(readProjectSocialDrafts(nextProjectId));
    setTradeDocs(savedTradeDocs.length ? savedTradeDocs : buildTradeDocumentsForProject(input, settings));
    setOperations(savedOperations.length ? savedOperations : buildOperationItemsForProject(input, settings));
  };

  useEffect(() => {
    const initialProjectId = getActiveResultProjectId();
    setProjectId(initialProjectId);
    loadOutputs(initialProjectId);
  }, []);

  const selectedProject = useMemo(
    () => projectOptions.find((project) => project.id === projectId),
    [projectOptions, projectId]
  );

  const detailText = useMemo(() => plainTextFromHtml(detailHtml), [detailHtml]);
  const socialCount = Object.keys(socialDrafts).length;
  const tradeCount = tradeDocs.length;
  const doneOperations = operations.filter((item) => item.status === "done").length;
  const projectQuery = `?project=${encodeURIComponent(projectId)}`;
  const detailEditorHref = `/project/${projectId}/editor`;
  const packageName = slugify(selectedProject?.name || projectId);
  const qualityChecks = useMemo(
    () => buildQualityChecks(detailHtml, detailText, socialDrafts, tradeDocs, operations),
    [detailHtml, detailText, socialDrafts, tradeDocs, operations]
  );
  const qualityScore = Math.round(
    (qualityChecks.filter((check) => check.ok).length / Math.max(qualityChecks.length, 1)) * 100
  );

  const saveSocial = () => {
    saveProjectSocialDrafts(projectId, socialDrafts);
    markSaved();
  };

  const saveTrade = () => {
    saveProjectTradeDocuments(projectId, tradeDocs);
    markSaved();
  };

  const saveOperations = () => {
    saveProjectOperations(projectId, operations);
    markSaved();
  };

  const downloadDetailHtml = () => {
    if (!detailHtml) return;
    downloadText(`${packageName}-detail-page.html`, detailHtml, "text/html;charset=utf-8");
  };

  const downloadSocialCsv = () => {
    downloadText(`${packageName}-sns-planner.csv`, socialToCsv(socialDrafts), "text/csv;charset=utf-8");
  };

  const downloadTradeMarkdown = () => {
    downloadText(`${packageName}-trade-documents.md`, tradeToMarkdown(tradeDocs), "text/markdown;charset=utf-8");
  };

  const downloadOperationsCsv = () => {
    downloadText(`${packageName}-export-operations.csv`, operationsToCsv(operations), "text/csv;charset=utf-8");
  };

  const downloadProjectPackage = () => {
    downloadText(
      `${packageName}-kexport-package.json`,
      JSON.stringify(
        {
          project: selectedProject || { id: projectId, name: projectId, meta: "" },
          qualityScore,
          qualityChecks,
          detailHtml,
          socialDrafts,
          tradeDocs,
          operations,
          exportedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      "application/json;charset=utf-8"
    );
  };

  const changeProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setActiveResultProjectId(nextProjectId);
    loadOutputs(nextProjectId);
  };

  const markSaved = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const updateSocial = (platform: string, patch: Partial<SocialDraft>) => {
    setSocialDrafts((current) => ({
      ...current,
      [platform]: { ...current[platform], ...patch },
    }));
  };

  const updateTrade = (index: number, patch: Partial<TradeDocument>) => {
    setTradeDocs((current) =>
      current.map((doc, docIndex) => (docIndex === index ? { ...doc, ...patch } : doc))
    );
  };

  const updateOperation = (index: number, patch: Partial<OperationItem>) => {
    setOperations((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      )
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/20 bg-brand-400/10 px-3 py-1 text-xs font-semibold text-brand-300">
          <ClipboardCheck className="h-3.5 w-3.5" />
          결과물 허브
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              완성본을 한 화면에서 보고, 필요한 곳을 바로 수정합니다
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">
              상세페이지, SNS 게시물, 무역 서류, 수출 운영 보드를 각각 찾아다니지 않고 이 화면에서 최종본 상태를 확인합니다.
            </p>
          </div>
          <div className="grid gap-2 sm:min-w-[320px]">
            <label className="text-xs font-semibold text-gray-500">프로젝트 선택</label>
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
            <button
              type="button"
              onClick={() => loadOutputs(projectId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-4 py-2.5 text-sm font-semibold text-gray-200 transition hover:bg-surface-200"
            >
              최신 저장본 다시 불러오기
            </button>
            <button
              type="button"
              onClick={downloadProjectPackage}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-400"
            >
              <Download className="h-4 w-4" />
              전체 결과 패키지 다운로드
            </button>
          </div>
        </div>
        <p className="mt-4 rounded-xl border border-white/[0.06] bg-surface-100/40 px-4 py-3 text-sm text-gray-400">
          현재 보는 프로젝트: <span className="font-semibold text-white">{selectedProject?.name || projectId}</span>
          {selectedProject?.meta ? <span> · {selectedProject.meta}</span> : null}
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        <SummaryCard
          icon={ImageIcon}
          title="상세페이지"
          value={detailHtml ? "저장됨" : "미생성"}
          detail={detailHtml ? `${countWords(detailText)}개 단어 수준의 최종 HTML` : "상세페이지 편집 화면에서 먼저 저장하세요."}
          href={detailEditorHref}
        />
        <SummaryCard
          icon={Share2}
          title="SNS 완성본"
          value={`${socialCount}개 채널`}
          detail={socialCount ? "채널별 카피와 이미지/영상 프롬프트 저장됨" : "SNS 플래너에서 자동 생성하세요."}
          href={`/social-planner${projectQuery}`}
        />
        <SummaryCard
          icon={FileText}
          title="무역 서류"
          value={`${tradeCount}개 문서`}
          detail={tradeCount ? "바이어 메일, 견적, 출하 체크 문서 저장됨" : "무역 서류 작성실에서 저장하세요."}
          href={`/trade-documents${projectQuery}`}
        />
        <SummaryCard
          icon={Truck}
          title="수출 운영"
          value={`${doneOperations}/${operations.length || 0} 완료`}
          detail={operations.length ? "담당자, 상태, 마감, 메모 운영 보드 저장됨" : "수출 운영 보드를 먼저 저장하세요."}
          href={`/export-operations${projectQuery}`}
        />
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">온라인 실무 기준 품질 체크</h2>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                상세페이지 구조, SNS 세로 규격, 무역 필수 문서, 운영 추적 기준을 한 번에 확인합니다.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-right">
            <p className="text-xs font-semibold text-emerald-200">출력 준비도</p>
            <p className="text-2xl font-bold text-white">{qualityScore}/100</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          {qualityChecks.map((check) => (
            <div
              key={`${check.area}-${check.label}`}
              className={`rounded-xl border p-4 ${
                check.ok
                  ? "border-emerald-400/20 bg-emerald-400/10"
                  : "border-amber-400/20 bg-amber-400/10"
              }`}
            >
              <div className="flex items-start gap-2">
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    check.ok ? "text-emerald-300" : "text-amber-300"
                  }`}
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    {check.area}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-white">{check.label}</h3>
                  <p className="mt-2 text-xs leading-5 text-gray-400">{check.detail}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <article className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <SectionHeader
            icon={ImageIcon}
            title="상세페이지 완성본"
            href={detailEditorHref}
            cta="상세페이지 수정"
            onDownload={downloadDetailHtml}
            downloadLabel="HTML 다운로드"
            downloadDisabled={!detailHtml}
          />
          {detailHtml ? (
            <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-white">
              <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs text-gray-500">상세페이지 최종 미리보기</span>
              </div>
              <iframe
                title="상세페이지 완성본 미리보기"
                srcDoc={detailHtml}
                className="h-[560px] w-full bg-white"
              />
            </div>
          ) : (
            <EmptyState
              title="아직 저장된 상세페이지가 없습니다"
              detail="상세페이지 편집 화면에서 저장하면 여기에 최종본이 표시됩니다."
              href={detailEditorHref}
              cta="상세페이지 만들기"
            />
          )}
        </article>

        <article className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <SectionHeader
            icon={Share2}
            title="SNS별 완성본"
            href={`/social-planner${projectQuery}`}
            cta="SNS 플래너 열기"
            onSave={saveSocial}
            onDownload={downloadSocialCsv}
            downloadLabel="CSV 다운로드"
            downloadDisabled={!socialCount}
          />
          <div className="mt-4 max-h-[620px] space-y-3 overflow-y-auto pr-1">
            {socialCount ? (
              Object.entries(socialDrafts).map(([platform, draft]) => (
                <div key={platform} className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
                  <h3 className="text-sm font-semibold text-white">{platform}</h3>
                  <input
                    value={draft.hook}
                    onChange={(event) => updateSocial(platform, { hook: event.target.value })}
                    className="mt-3 w-full rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm font-semibold text-gray-100 outline-none focus:border-brand-400/50"
                  />
                  <textarea
                    value={draft.caption}
                    rows={5}
                    onChange={(event) => updateSocial(platform, { caption: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm leading-6 text-gray-200 outline-none focus:border-brand-400/50"
                  />
                  <input
                    value={draft.hashtags}
                    onChange={(event) => updateSocial(platform, { hashtags: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs text-brand-300 outline-none focus:border-brand-400/50"
                  />
                  <textarea
                    value={draft.visualPrompt}
                    rows={3}
                    onChange={(event) => updateSocial(platform, { visualPrompt: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs leading-5 text-gray-300 outline-none focus:border-brand-400/50"
                    placeholder="이미지/영상 제작 프롬프트"
                  />
                  <input
                    value={draft.schedule}
                    onChange={(event) => updateSocial(platform, { schedule: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs text-gray-300 outline-none focus:border-brand-400/50"
                    placeholder="업로드 일정"
                  />
                </div>
              ))
            ) : (
              <EmptyState
                title="SNS 저장본이 없습니다"
                detail="SNS 플래너에서 상세페이지 이미지 기반 자동 생성을 실행하세요."
                href={`/social-planner${projectQuery}`}
                cta="SNS 플래너로 이동"
              />
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <SectionHeader
            icon={FileText}
            title="무역서류 완성본"
            href={`/trade-documents${projectQuery}`}
            cta="서류 작성실 열기"
            onSave={saveTrade}
            onDownload={downloadTradeMarkdown}
            downloadLabel="Markdown 다운로드"
            downloadDisabled={!tradeDocs.length}
          />
          <div className="mt-4 space-y-3">
            {tradeDocs.length ? (
              tradeDocs.map((doc, index) => (
                <div key={`${doc.title}-${index}`} className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
                  <input
                    value={doc.title}
                    onChange={(event) => updateTrade(index, { title: event.target.value })}
                    className="w-full rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-brand-400/50"
                  />
                  <input
                    value={doc.purpose}
                    onChange={(event) => updateTrade(index, { purpose: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs text-gray-300 outline-none focus:border-brand-400/50"
                  />
                  <textarea
                    value={doc.body}
                    rows={7}
                    onChange={(event) => updateTrade(index, { body: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 font-mono text-xs leading-5 text-gray-200 outline-none focus:border-brand-400/50"
                  />
                  <textarea
                    value={doc.checklist.join("\n")}
                    rows={3}
                    onChange={(event) =>
                      updateTrade(index, {
                        checklist: event.target.value
                          .split("\n")
                          .map((item) => item.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-2 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs leading-5 text-gray-300 outline-none focus:border-brand-400/50"
                    placeholder="체크리스트를 한 줄에 하나씩 입력"
                  />
                </div>
              ))
            ) : (
              <EmptyState
                title="무역 서류 저장본이 없습니다"
                detail="무역 서류 작성실에서 문서를 저장하면 여기에 표시됩니다."
                href={`/trade-documents${projectQuery}`}
                cta="서류 작성실로 이동"
              />
            )}
          </div>
        </article>

        <article className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <SectionHeader
            icon={Truck}
            title="수출운영 완성본"
            href={`/export-operations${projectQuery}`}
            cta="운영 보드 열기"
            onSave={saveOperations}
            onDownload={downloadOperationsCsv}
            downloadLabel="CSV 다운로드"
            downloadDisabled={!operations.length}
          />
          <div className="mt-4 space-y-3">
            {operations.length ? (
              operations.map((item, index) => (
                <div key={`${item.title}-${index}`} className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
                  <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
                    <input
                      value={item.title}
                      onChange={(event) => updateOperation(index, { title: event.target.value })}
                      className="rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-brand-400/50"
                    />
                    <select
                      value={item.status}
                      onChange={(event) => updateOperation(index, { status: event.target.value as OperationItem["status"] })}
                      className="rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-400/50"
                    >
                      <option value="todo">대기</option>
                      <option value="doing">진행</option>
                      <option value="done">완료</option>
                    </select>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <input
                      value={item.owner}
                      onChange={(event) => updateOperation(index, { owner: event.target.value })}
                      className="rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs text-gray-300 outline-none focus:border-brand-400/50"
                    />
                    <input
                      value={item.due}
                      onChange={(event) => updateOperation(index, { due: event.target.value })}
                      className="rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs text-gray-300 outline-none focus:border-brand-400/50"
                    />
                  </div>
                  <textarea
                    value={item.memo}
                    rows={3}
                    onChange={(event) => updateOperation(index, { memo: event.target.value })}
                    className="mt-2 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-50 px-3 py-2 text-xs leading-5 text-gray-300 outline-none focus:border-brand-400/50"
                  />
                </div>
              ))
            ) : (
              <EmptyState
                title="운영 보드 저장본이 없습니다"
                detail="수출 운영 화면에서 업무 보드를 저장하면 여기에 표시됩니다."
                href={`/export-operations${projectQuery}`}
                cta="운영 보드로 이동"
              />
            )}
          </div>
        </article>
      </section>

      {saved && (
        <div className="fixed bottom-5 right-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl">
          결과물 허브에서 수정한 내용이 저장되었습니다.
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  title,
  value,
  detail,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  detail: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5 transition hover:border-brand-400/30 hover:bg-surface-100/70"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/10 text-brand-300">
          <Icon className="h-5 w-5" />
        </div>
        <ArrowUpRight className="h-4 w-4 text-gray-500" />
      </div>
      <p className="mt-4 text-xs font-semibold text-gray-500">{title}</p>
      <h2 className="mt-1 text-xl font-bold text-white">{value}</h2>
      <p className="mt-2 text-xs leading-5 text-gray-500">{detail}</p>
    </Link>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  href,
  cta,
  onSave,
  onDownload,
  downloadLabel = "다운로드",
  downloadDisabled = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  href: string;
  cta: string;
  onSave?: () => void;
  onDownload?: () => void;
  downloadLabel?: string;
  downloadDisabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-brand-300" />
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
            disabled={downloadDisabled}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-surface-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadLabel}
          </button>
        )}
        {onSave && (
          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-400"
          >
            <Save className="h-3.5 w-3.5" />
            저장
          </button>
        )}
        <Link
          href={href}
          className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-surface-200"
        >
          <PenLine className="h-3.5 w-3.5" />
          {cta}
        </Link>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  detail,
  href,
  cta,
}: {
  title: string;
  detail: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="mt-4 rounded-xl border border-dashed border-white/[0.12] bg-surface-100/30 p-6 text-center">
      <AlertCircle className="mx-auto h-8 w-8 text-amber-300" />
      <h3 className="mt-3 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-500">{detail}</p>
      <Link
        href={href}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400"
      >
        <CheckCircle2 className="h-4 w-4" />
        {cta}
      </Link>
    </div>
  );
}
