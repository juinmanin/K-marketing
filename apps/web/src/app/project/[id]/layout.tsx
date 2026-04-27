"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  PenTool,
  Share2,
  Sparkles,
  Upload,
} from "lucide-react";
import { clsx } from "clsx";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import {
  buildHeadlineVariants,
  getGeneratedHtml,
  getLocalizedContext,
} from "@/lib/project-workspace";
import {
  DEFAULT_SETTINGS,
  getKexportSettings,
  type KexportSettings,
} from "@/lib/settings";

const STEPS = [
  { id: "input", label: "파일 업로드", icon: Upload, path: "input" },
  { id: "generate", label: "AI 생성", icon: Sparkles, path: "generate" },
  { id: "editor", label: "편집", icon: PenTool, path: "editor" },
  { id: "export", label: "내보내기", icon: Share2, path: "export" },
];

function getFirstHeading(html: string) {
  return html.match(/<h1[^>]*>(.*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "") || "";
}

function titleLeaksWrongLanguage(title: string, locale: string) {
  if (!title) return true;
  if (/Kimchi|Target market|Category:|Tone:|Localized Market Strategy|Content language|Promotional tone|Currency:|INCELLSHOP for|tailored for|This page introduces|Contact us for export partnership|Editable Product Visuals/i.test(title)) {
    return true;
  }
  if (locale === "ja-JP") {
    return /[\u3131-\u318e\uac00-\ud7a3]|[A-Za-z]{3,}/.test(title);
  }
  return false;
}

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useParams();
  const projectId = params.id as string;
  const [settings, setSettings] = useState<KexportSettings>(DEFAULT_SETTINGS);
  const [generatedTitle, setGeneratedTitle] = useState("");

  useEffect(() => {
    const refresh = () => {
      setSettings(getKexportSettings());
      setGeneratedTitle(getFirstHeading(getGeneratedHtml(projectId)));
    };

    refresh();
    window.addEventListener("kexport:settings-updated", refresh);
    window.addEventListener("kexport:generated-updated", refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener("kexport:settings-updated", refresh);
      window.removeEventListener("kexport:generated-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [projectId, pathname]);

  const currentStepIndex = STEPS.findIndex((step) =>
    pathname.includes(`/${step.path}`)
  );

  const context = useMemo(() => getLocalizedContext(settings), [settings]);

  const projectTitle = useMemo(() => {
    if (!titleLeaksWrongLanguage(generatedTitle, context.locale)) {
      return generatedTitle;
    }

    return buildHeadlineVariants(settings)[0];
  }, [context.locale, generatedTitle, settings]);

  const projectSubtitle = useMemo(() => {
    if (context.locale === "ja-JP") {
      return `${context.market} · ${context.subcategory} · ${context.language} · 番号: ${projectId}`;
    }

    return `${context.market} · ${context.subcategory} · ${context.language} · ID: ${projectId}`;
  }, [context, projectId]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="ml-[260px] flex flex-1 flex-col transition-all duration-300">
        <Header />

        <div className="border-b border-white/[0.06] bg-surface-50/50 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-6 py-4">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-surface-100/50 text-gray-400 transition-colors hover:bg-surface-200/50 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {projectTitle}
                </h2>
                <p className="text-xs text-gray-500">{projectSubtitle}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center">
              {STEPS.map((step, i) => {
                const isActive = i === currentStepIndex;
                const isCompleted = i < currentStepIndex;
                const StepIcon = isCompleted ? Check : step.icon;

                return (
                  <div key={step.id} className="flex flex-1 items-center">
                    <Link
                      href={`/project/${projectId}/${step.path}`}
                      className={clsx(
                        "group flex items-center gap-2.5 rounded-xl px-3 py-2 transition-all",
                        isActive && "bg-brand-500/10",
                        !isActive && "hover:bg-white/[0.03]"
                      )}
                    >
                      <div
                        className={clsx(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                          isCompleted &&
                            "border-emerald-500 bg-emerald-500/20 text-emerald-400",
                          isActive &&
                            "border-brand-500 bg-brand-500/20 text-brand-400 shadow-glow",
                          !isActive &&
                            !isCompleted &&
                            "border-surface-400 text-gray-500 group-hover:border-gray-400"
                        )}
                      >
                        <StepIcon className="h-3.5 w-3.5" />
                      </div>
                      <span
                        className={clsx(
                          "text-sm font-medium transition-colors",
                          isActive && "text-brand-300",
                          isCompleted && "text-emerald-400",
                          !isActive && !isCompleted && "text-gray-500"
                        )}
                      >
                        {step.label}
                      </span>
                    </Link>

                    {i < STEPS.length - 1 && (
                      <div className="mx-1 h-[2px] flex-1">
                        <div
                          className={clsx(
                            "h-full rounded-full transition-colors",
                            i < currentStepIndex
                              ? "bg-emerald-500/40"
                              : "bg-surface-300"
                          )}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <main className="flex-1 p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
