"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Mail,
  Package,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_RESULT_PROJECT_ID,
  getActiveResultProjectId,
  getResultProjectOptions,
  readProjectTradeDocuments,
  saveProjectTradeDocuments,
  setActiveResultProjectId,
  type ResultProjectOption,
  type TradeDocument,
} from "@/lib/project-results";
import { buildTradeDocumentsForProject } from "@/lib/export-workflow-templates";
import { getProjectInput } from "@/lib/project-workspace";
import { getKexportSettings } from "@/lib/settings";

type DocumentDraft = TradeDocument;

const DEFAULT_DOCUMENTS: DocumentDraft[] = [
  {
    title: "바이어 첫 제안 메일",
    purpose: "해외 바이어에게 처음 보내는 제품 소개 및 샘플 제안 메일",
    body:
      "Subject: Korean export product proposal for your market\n\nHello,\n\nWe are pleased to introduce our Korean export-ready product for your market. The product is designed to deliver clear consumer value while supporting buyer needs such as reliable supply, clear product information, and flexible partnership discussion.\n\nKey points:\n- Product benefit:\n- Differentiation:\n- Certifications / trust information:\n- MOQ / lead time:\n\nIf this category is relevant to your current sourcing plan, we would be happy to share samples, pricing, and detailed specifications.\n\nBest regards,",
    checklist: ["제품명", "핵심 USP", "인증/시험 정보", "샘플 가능 여부", "담당자 연락처"],
  },
  {
    title: "견적/거래 조건 문서",
    purpose: "Quotation, PI 작성 전 가격과 거래 조건을 정리하는 문서",
    body:
      "Quotation Summary\n\nProduct:\nUnit price:\nMOQ:\nLead time:\nIncoterms:\nPayment terms:\nOEM/ODM availability:\nPackaging option:\nValidity:\n\nNotes:\n- Final pricing may vary depending on order quantity, packaging, and destination.\n- Required certificates and labels should be confirmed before shipment.",
    checklist: ["단가", "MOQ", "납기", "Incoterms", "결제 조건", "포장 방식"],
  },
  {
    title: "출하 전 체크리스트",
    purpose: "샘플 또는 초도 물량 출하 전에 누락을 막는 운영 체크 문서",
    body:
      "Pre-shipment Checklist\n\nProduct name:\nDestination country:\nBuyer:\nShipment date:\n\nDocuments:\n[ ] Commercial Invoice\n[ ] Packing List\n[ ] Certificate of Origin\n[ ] Test report / COA\n[ ] Label artwork approval\n[ ] Product photos\n\nFinal check:\n[ ] Quantity confirmed\n[ ] Packaging confirmed\n[ ] Address confirmed\n[ ] Tracking / forwarder confirmed",
    checklist: ["CI", "Packing List", "원산지", "라벨", "수량", "배송 정보"],
  },
  {
    title: "규제/신뢰 정보 블록",
    purpose: "상세페이지와 제안서에 함께 쓰는 인증, 시험, 제조 정보 문구",
    body:
      "Trust Information\n\nOrigin:\nManufacturing country:\nManufacturer:\nCertifications:\nTest reports:\nPatent / trademark:\nExport history:\nShelf life / storage:\nCompliance notes:\n\nRecommended wording:\nAll product claims should be reviewed against the target country's advertising and import regulations before publication.",
    checklist: ["원산지", "제조국", "인증서", "시험성적서", "특허/상표", "규제 주의문구"],
  },
];

export default function TradeDocumentsPage() {
  const [projectId, setProjectId] = useState(DEFAULT_RESULT_PROJECT_ID);
  const [projectOptions, setProjectOptions] = useState<ResultProjectOption[]>([]);
  const [documents, setDocuments] = useState<DocumentDraft[]>(DEFAULT_DOCUMENTS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [saved, setSaved] = useState(false);

  const buildGeneratedDocuments = (nextProjectId = projectId) => {
    const settings = getKexportSettings();
    return buildTradeDocumentsForProject(getProjectInput(nextProjectId, settings), settings);
  };

  useEffect(() => {
    const queryProjectId = new URLSearchParams(window.location.search).get("project");
    const initialProjectId = queryProjectId || getActiveResultProjectId();
    setProjectId(initialProjectId);
    setActiveResultProjectId(initialProjectId);
    setProjectOptions(getResultProjectOptions());
    const stored = readProjectTradeDocuments(initialProjectId);
    setDocuments(stored.length ? stored : buildGeneratedDocuments(initialProjectId));
  }, []);

  const active = documents[activeIndex] || documents[0];

  const updateActive = (patch: Partial<DocumentDraft>) => {
    setDocuments((current) =>
      current.map((document, index) =>
        index === activeIndex ? { ...document, ...patch } : document
      )
    );
    setSaved(false);
  };

  const save = () => {
    saveProjectTradeDocuments(projectId, documents);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const changeProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setActiveResultProjectId(nextProjectId);
    const stored = readProjectTradeDocuments(nextProjectId);
    setDocuments(stored.length ? stored : buildGeneratedDocuments(nextProjectId));
    setActiveIndex(0);
    const nextUrl = `${window.location.pathname}?project=${encodeURIComponent(nextProjectId)}`;
    window.history.replaceState(null, "", nextUrl);
  };

  const regenerateFromProject = () => {
    setDocuments(buildGeneratedDocuments(projectId));
    setActiveIndex(0);
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="rounded-2xl border border-white/[0.06] bg-surface-50 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <FileText className="h-3.5 w-3.5" />
          무역 서류 편집창
        </div>
        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              바이어 응대, 견적, 출하 전 문서를 프로젝트 단위로 작성합니다
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-gray-400">
              상세페이지 편집기로 이동하지 않고, 이 화면에서 무역 문서 내용을 직접 수정하고 저장합니다.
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
            문서 저장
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
          현재 무역서류 저장 위치:{" "}
          <span className="font-semibold text-white">
            {projectOptions.find((project) => project.id === projectId)?.name || projectId}
          </span>
        </p>
      </section>

      <section className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <aside className="space-y-3 rounded-2xl border border-white/[0.06] bg-surface-50 p-4">
          {documents.map((document, index) => {
            const icons = [Mail, ClipboardList, Package, ShieldCheck];
            const Icon = icons[index] || FileText;
            return (
              <button
                key={document.title}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  activeIndex === index
                    ? "border-brand-400/50 bg-brand-500/10"
                    : "border-white/[0.06] bg-surface-100/40 hover:border-white/15"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-brand-300" />
                  <span className="text-sm font-semibold text-white">{document.title}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-gray-500">{document.purpose}</p>
              </button>
            );
          })}
        </aside>

        <article className="rounded-2xl border border-white/[0.06] bg-surface-50 p-5">
          <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-gray-400">문서 제목</span>
                <input
                  value={active.title}
                  onChange={(event) => updateActive({ title: event.target.value })}
                  className="w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-100 outline-none focus:border-brand-400/50"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-gray-400">사용 목적</span>
                <input
                  value={active.purpose}
                  onChange={(event) => updateActive({ purpose: event.target.value })}
                  className="w-full rounded-xl border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-100 outline-none focus:border-brand-400/50"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-gray-400">문서 본문</span>
                <textarea
                  value={active.body}
                  rows={20}
                  onChange={(event) => updateActive({ body: event.target.value })}
                  className="w-full resize-y rounded-xl border border-white/[0.06] bg-surface-100/50 px-4 py-3 font-mono text-sm leading-6 text-gray-100 outline-none focus:border-brand-400/50"
                />
              </label>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-surface-100/40 p-4">
              <h2 className="text-sm font-semibold text-white">필수 확인 항목</h2>
              <div className="mt-4 space-y-2">
                {active.checklist.map((item) => (
                  <div key={item} className="flex items-start gap-2 text-xs leading-5 text-gray-400">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
      </section>

      {saved && (
        <div className="fixed bottom-5 right-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl">
          무역 서류가 저장되었습니다.
        </div>
      )}
    </div>
  );
}
