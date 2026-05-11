"use client";

import { useState } from "react";
import { Check, Download, FileImage, FileText, Loader2, X } from "lucide-react";
import { clsx } from "clsx";
import { buildExportDocument } from "@/lib/export-document";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  html: string;
  projectId: string;
  contentId: string;
}

const FORMATS = [
  { id: "html", label: "HTML", desc: "보이는 스타일을 포함한 웹 상세페이지 파일", icon: FileText, ready: true },
  { id: "pdf", label: "PDF", desc: "브라우저 인쇄창에서 PDF로 저장", icon: FileText, ready: true },
  { id: "docx", label: "DOCX", desc: "서버 변환 연동 예정", icon: FileText, ready: false },
  { id: "images", label: "이미지 팩", desc: "SNS 이미지 세트 연동 예정", icon: FileImage, ready: false },
];

export function ExportModal({
  open,
  onClose,
  html,
  projectId,
}: ExportModalProps) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [selectedFormat, setSelectedFormat] = useState("html");

  if (!open) return null;

  const documentHtml = buildExportDocument(html, `kexport-${projectId}`);

  const handleDownload = async (formatId: string) => {
    setDownloading(formatId);

    if (formatId === "html") {
      const blob = new Blob([documentHtml], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kexport-${projectId}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (formatId === "pdf") {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(documentHtml);
        printWindow.document.close();
        printWindow.focus();
        window.setTimeout(() => printWindow.print(), 300);
      }
    }

    setCompleted((prev) => new Set(prev).add(formatId));
    setDownloading(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md animate-slide-up glass-card p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="text-lg font-bold text-white">내보내기</h2>
        <p className="mt-1 text-sm text-gray-400">
          미리보기와 같은 스타일로 저장합니다.
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08] bg-white">
          <iframe
            srcDoc={documentHtml}
            className="h-32 w-full border-0 pointer-events-none"
            sandbox="allow-same-origin"
            title="export preview"
          />
        </div>

        <div className="mt-4 space-y-2">
          {FORMATS.map((fmt) => {
            const isDone = completed.has(fmt.id);
            const isLoading = downloading === fmt.id;
            return (
              <button
                key={fmt.id}
                onClick={() => fmt.ready && setSelectedFormat(fmt.id)}
                disabled={!fmt.ready || isLoading}
                className={clsx(
                  "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                  selectedFormat === fmt.id && "border-brand-500/40 bg-brand-500/10",
                  fmt.ready
                    ? "border-white/[0.06] hover:border-brand-500/30 hover:bg-brand-500/5"
                    : "border-white/[0.04] opacity-40 cursor-not-allowed",
                  isDone && "border-emerald-500/30 bg-emerald-500/5"
                )}
              >
                <div
                  className={clsx(
                    "flex h-10 w-10 items-center justify-center rounded-lg",
                    isDone ? "bg-emerald-500/15" : "bg-surface-200/50"
                  )}
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-brand-400" />
                  ) : isDone ? (
                    <Check className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <fmt.icon className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-200">{fmt.label}</p>
                  <p className="text-xs text-gray-500">{fmt.desc}</p>
                </div>
                {fmt.ready ? (
                  <Download className="h-4 w-4 text-gray-500" />
                ) : (
                  <span className="rounded-full bg-surface-300/50 px-2 py-0.5 text-[10px] text-gray-500">
                    준비 중
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => handleDownload(selectedFormat)}
          disabled={Boolean(downloading)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl gradient-bg px-4 py-3 text-sm font-semibold text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110 disabled:cursor-not-allowed disabled:bg-surface-300 disabled:text-gray-500 disabled:shadow-none"
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : completed.has(selectedFormat) ? (
            <Check className="h-4 w-4" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          저장
        </button>
      </div>
    </div>
  );
}
