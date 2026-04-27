"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Download,
  Edit3,
  Eye,
  Languages,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { clsx } from "clsx";
import { HeadlineVariants } from "@/components/editor/headline-variants";
import { DevicePreview } from "@/components/editor/device-preview";
import { ExportModal } from "@/components/editor/export-modal";
import { ImageStudio } from "@/components/editor/image-studio";
import { ExpertOrchestrationPanel } from "@/components/editor/expert-orchestration-panel";
import { useAutosave } from "@/hooks/use-autosave";
import {
  buildGeneratedHtml,
  buildHeadlineVariants,
  buildKoreanDraftHtml,
  getCompetitorImageUrls,
  getExtractsByRole,
  getGeneratedHtml,
  getGeneratedLayout,
  getKoreanDraftHtml,
  getLocalizedContext,
  getProjectImageUrls,
  getProjectExtracts,
  getProjectInput,
  LOCALIZED_EXPORT_VERSION,
  saveGeneratedHtml,
  saveGeneratedLayout,
  saveKoreanDraftHtml,
  type LinkExtract,
} from "@/lib/project-workspace";
import { getKexportSettings } from "@/lib/settings";
import {
  buildExpertOrchestrationPlan,
  type ExpertOrchestrationPlan,
} from "@/lib/expert-orchestration";
import {
  appendImageBlockToLayout,
  buildLayoutDocumentFromHtml,
  createLayoutDocumentHash,
  normalizeLayoutDocument,
  renderLayoutDocumentToHtml,
  type LayoutDocument,
  type LayoutImageBlock,
  type LayoutSection,
  updateFirstHeadingInLayout,
} from "@/lib/layout-document";
import {
  resolveLayoutDocumentImageAssets,
  saveEditorImageAsset,
} from "@/lib/editor-image-assets";
import {
  formatQualityGateIssues,
  hasBlockingQualityIssues,
  validateDetailQualityGate,
} from "@/lib/content-quality-gate";

type EditorStage = "draft" | "localized";

function getFirstHeading(html: string) {
  return html.match(/<h1[^>]*>(.*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "") || "";
}

function shouldRebuildForSettings(html: string, locale: string) {
  if (!html) return true;
  if (!html.includes(`data-kexport-locale="${locale}"`)) return true;
  if (!html.includes(`data-kexport-version="${LOCALIZED_EXPORT_VERSION}"`)) {
    return true;
  }
  if (locale !== "ko-KR" && /[\u3131-\u318e\uac00-\ud7a3]/.test(html.replace(/<script[\s\S]*?<\/script>/gi, ""))) {
    return true;
  }

  return /Kimchi|Target market|Category:|Tone:|Localized Market Strategy|Content language|Promotional tone|Currency:|INCELLSHOP for|tailored for|This page introduces|Contact us for export partnership|Editable Product Visuals/i.test(
    html
  );
}

function countMatches(value: string, pattern: RegExp) {
  return value.match(pattern)?.length || 0;
}

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function hasKoreanText(value: string) {
  return /[\u3131-\u318e\uac00-\ud7a3]/.test(value);
}

function preferredImageCopy({
  stage,
  language,
  category,
  overlayText,
}: {
  stage: EditorStage;
  language: string;
  category: string;
  overlayText: string;
}) {
  const source = compactText(overlayText);
  if (stage === "draft") {
    return source || "\ub9e4\uc77c\uc758 \ucf00\uc5b4\uc5d0, \ub354 \uae68\ub057\ud55c \uc778\uc0c1\uc744.";
  }
  if (source && !hasKoreanText(source)) return source;

  const target = `${language} ${category}`.toLowerCase();
  if (/bahasa|melayu|malaysia/.test(target)) {
    return [
      "Rutin harian yang terasa lebih segar",
      "Penjagaan Korea dengan sentuhan premium",
      "Lihat sekarang",
    ].join("\n");
  }
  if (/japan|japanese|\u65e5\u672c/.test(target)) {
    return [
      "\u6bce\u65e5\u306e\u30b1\u30a2\u3092\u3001\u3082\u3063\u3068\u6e05\u6f54\u306a\u5370\u8c61\u306b\u3002",
      "\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u306a\u30c7\u30a4\u30ea\u30fc\u30b1\u30a2",
      "\u8a73\u3057\u304f\u898b\u308b",
    ].join("\n");
  }

  return [
    "A fresher daily care ritual",
    "Premium Korean skincare, made easy",
    "See it now",
  ].join("\n");
}

function base64ToBlob(base64: string, mimeType: string) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read image blob."));
    reader.readAsDataURL(blob);
  });
}

async function fetchLocalImageBlob(src: string) {
  if (!src || /^https?:\/\//i.test(src)) return null;

  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    return await response.blob();
  } catch {
    return null;
  }
}

function buildImageRegenerationPrompt({
  stage,
  section,
  block,
  overlayText,
  market,
  language,
  category,
  productName,
  brandName,
  tone,
  imagePromptGuide,
}: {
  stage: EditorStage;
  section: LayoutSection;
  block: LayoutImageBlock;
  overlayText: string;
  market: string;
  language: string;
  category: string;
  productName: string;
  brandName: string;
  tone: string;
  imagePromptGuide: string;
}) {
  let copy =
    compactText(overlayText) ||
    compactText(block.caption || "") ||
    compactText(block.alt || "") ||
    "제품의 핵심 효능과 구매 행동을 이끄는 짧은 광고 문구";
  const targetLanguage = stage === "draft" ? "Korean" : language;
  const targetMarket = stage === "draft" ? "Korea draft review" : market;
  copy = preferredImageCopy({
    stage,
    language: targetLanguage,
    category,
    overlayText: copy,
  });

  return [
    "Create one finished premium ecommerce detail-page advertising image from the reference product image.",
    "The result must look like a high-end commercial product campaign image, not a screenshot, editor canvas, catalog crop, or simple text overlay.",
    "Use elegant premium skincare advertising direction: soft studio lighting, refined composition, clean negative space, fresh cosmetic texture, subtle glow, polished retail campaign mood.",
    "If the reference contains Korean text or unwanted text, visually cover/remove it and redesign that area cleanly.",
    "Keep the real product identity, package shape, logo placement, and commercial realism. Do not introduce competitor products or unrelated brands.",
    `Brand: ${brandName}`,
    `Product: ${productName}`,
    `Category: ${category}`,
    `Target market: ${targetMarket}`,
    `Output language for visible copy: ${targetLanguage}`,
    `Marketing tone: ${tone}`,
    imagePromptGuide ? `Company image prompt guide: ${imagePromptGuide}` : "",
    `Section role: ${section.label || section.variant}`,
    `Copy to integrate as visible design text: ${copy}`,
    "Visible copy must use only the output language. Absolutely no Hangul/Korean text unless the output language is Korean.",
    "Use separated small text blocks, not one huge opaque panel. Keep the product visible first.",
    "Place the copy as short, readable banner typography directly on the visual, with enough contrast and whitespace.",
    "Do not include strategy notes, labels, explanations, prompt text, markdown, UI chrome, watermarks, or placeholder boxes.",
    "Avoid medical, guaranteed-effect, before-after, or exaggerated claims unless the copy already uses a safe qualified form.",
    "Use a mobile-detail-page friendly 4:5 or 9:16 composition.",
    "Use a mobile-detail-page friendly composition. The product must be visible first, with modern export-ready advertising styling.",
  ].filter(Boolean).join("\n");
}

function shouldRebuildKoreanDraft(html: string) {
  if (!html) return true;
  if (!html.includes('data-kexport-draft-locale="ko-KR"')) return true;
  if (!html.includes('data-kexport-draft-version="v6-image-copy-draft"')) return true;

  const text = html.replace(/<[^>]*>/g, " ");
  const hangulCount = countMatches(text, /[\u3131-\u318e\uac00-\ud7a3]/g);
  const japaneseCount = countMatches(text, /[\u3040-\u30ff]/g);

  if (
    /경쟁사\/시장 분석|벤치마킹 포인트|추천 페이지 구조|제품 핵심 가치 정리|바이어용 세일즈 포인트|메타 디스크립션|이미지 생성\/편집용 프롬프트/.test(
      text
    )
  ) {
    return true;
  }

  return (
    hangulCount < 20 ||
    japaneseCount > hangulCount ||
    /작업용 초안|적어주세요|추가하세요|이미지 작업 메모|현지화 요청 메모/.test(text)
  );
}

function prepareEditableLayout(document: LayoutDocument) {
  const next = normalizeLayoutDocument(document);
  const hero = next.sections[0];

  if (!hero || hero.variant !== "hero" || hero.blocks.some((block) => block.kind === "image")) {
    return next;
  }

  const visualSectionIndex = next.sections.findIndex(
    (section, index) =>
      index > 0 && section.blocks.some((block) => block.kind === "image")
  );

  if (visualSectionIndex < 0) return next;

  const visualSection = next.sections[visualSectionIndex];
  const imageIndex = visualSection.blocks.findIndex((block) => block.kind === "image");
  if (imageIndex < 0) return next;

  const [imageBlock] = visualSection.blocks.splice(imageIndex, 1);
  hero.blocks.push(imageBlock);

  if (!visualSection.blocks.length) {
    next.sections.splice(visualSectionIndex, 1);
  }

  return normalizeLayoutDocument(next);
}

export default function EditorPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [draftHtml, setDraftHtml] = useState("");
  const [draftLayout, setDraftLayout] = useState<LayoutDocument | null>(null);
  const [localizedHtml, setLocalizedHtml] = useState("");
  const [localizedLayout, setLocalizedLayout] = useState<LayoutDocument | null>(null);
  const [stage, setStage] = useState<EditorStage>("draft");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportHtml, setExportHtml] = useState("");
  const [imageStudioOpen, setImageStudioOpen] = useState(false);
  const [selectedHeadline, setSelectedHeadline] = useState(0);
  const [headlineVariants, setHeadlineVariants] = useState<string[]>([]);
  const [expertPlan, setExpertPlan] = useState<ExpertOrchestrationPlan | null>(null);
  const [imageStudioSource, setImageStudioSource] = useState<string | undefined>();
  const [competitorReferences, setCompetitorReferences] = useState<LinkExtract[]>([]);
  const [competitorImages, setCompetitorImages] = useState<string[]>([]);
  const [imageGenerationNotice, setImageGenerationNotice] = useState("");
  const [qualityGateNotice, setQualityGateNotice] = useState("");

  const activeHtml = stage === "draft" ? draftHtml : localizedHtml;
  const getContent = useCallback(() => activeHtml, [activeHtml]);
  const { saveToServer } = useAutosave(projectId, "mock-content-id", getContent);

  const runDetailQualityGate = useCallback(
    (html: string, locale?: string, alertOnBlock = false) => {
      const settings = getKexportSettings();
      const context = getLocalizedContext(settings);
      const input = getProjectInput(projectId, settings);
      const extracts = getProjectExtracts(projectId);
      const issues = validateDetailQualityGate({
        html,
        locale: locale || context.locale,
        input,
        extracts,
      });
      const message = formatQualityGateIssues(issues);
      setQualityGateNotice(message);
      const blocked = hasBlockingQualityIssues(issues);
      if (blocked && alertOnBlock) {
        window.alert(`품질 게이트가 저장을 차단했습니다.\n\n${message}`);
      }
      return { blocked, issues, message };
    },
    [projectId]
  );

  const syncDraftDocument = useCallback(
    (nextLayout: LayoutDocument, persist = true) => {
      const normalized = prepareEditableLayout(nextLayout);
      const nextHtml = renderLayoutDocumentToHtml(normalized, {
        articleClass: "kexport-draft",
        draftMode: true,
        locale: "ko-KR",
        version: "v6-image-copy-draft",
        projectId,
      });
      normalized.sourceHash = createLayoutDocumentHash(nextHtml);

      setDraftLayout(normalized);
      setDraftHtml(nextHtml);

      if (persist) {
        saveKoreanDraftHtml(projectId, nextHtml);
      }

      return { layout: normalized, html: nextHtml };
    },
    [projectId]
  );

  const syncLocalizedDocument = useCallback(
    (nextLayout: LayoutDocument, persist = true) => {
      const normalized = prepareEditableLayout(nextLayout);
      const nextHtml = renderLayoutDocumentToHtml(normalized, {
        locale: normalized.locale,
        version: LOCALIZED_EXPORT_VERSION,
        projectId,
      });
      normalized.sourceHash = createLayoutDocumentHash(nextHtml);

      setLocalizedLayout(normalized);
      setLocalizedHtml(nextHtml);

      if (persist) {
        const gate = runDetailQualityGate(nextHtml, normalized.locale);
        if (!gate.blocked) {
          saveGeneratedLayout(projectId, normalized);
          saveGeneratedHtml(projectId, nextHtml);
        }
      }

      return { layout: normalized, html: nextHtml };
    },
    [projectId, runDetailQualityGate]
  );

  const buildLocalizedNow = useCallback(
    (draftToSave = draftHtml) => {
      const settings = getKexportSettings();
      const context = getLocalizedContext(settings);
      const input = getProjectInput(projectId, settings);
      const extracts = getProjectExtracts(projectId);
      const nextLocalized = buildGeneratedHtml(
        projectId,
        input,
        extracts,
        settings,
        draftToSave
      );
      const nextLayout = prepareEditableLayout(
        buildLayoutDocumentFromHtml(nextLocalized, context.locale)
      );

      saveKoreanDraftHtml(projectId, draftToSave);
      const { html: renderedHtml } = syncLocalizedDocument(nextLayout);
      setHeadlineVariants(buildHeadlineVariants(settings, getFirstHeading(renderedHtml)));
      setExpertPlan(buildExpertOrchestrationPlan(settings, input, extracts, context));
      setSelectedHeadline(0);
      return { html: renderedHtml, layout: nextLayout };
    },
    [draftHtml, projectId, syncLocalizedDocument]
  );

  const buildOutputHtml = useCallback(
    async (documentOverride?: LayoutDocument | null) => {
      const sourceDocument = documentOverride || localizedLayout;
      if (!sourceDocument) return localizedHtml;
      const hydrated = await resolveLayoutDocumentImageAssets(sourceDocument, "data-url");
      return renderLayoutDocumentToHtml(hydrated, {
        locale: hydrated.locale,
        version: LOCALIZED_EXPORT_VERSION,
        projectId,
      });
    },
    [localizedHtml, localizedLayout]
  );

  useEffect(() => {
    const settings = getKexportSettings();
    const context = getLocalizedContext(settings);
    const input = getProjectInput(projectId, settings);
    const extracts = getProjectExtracts(projectId);
    const competitorExtracts = getExtractsByRole(extracts, input, "competitor");
    const firstImage = getProjectImageUrls(input, extracts, 1)[0];
    let nextDraft = getKoreanDraftHtml(projectId);
    let nextDraftLayout: LayoutDocument;
    let nextLocalized = getGeneratedHtml(projectId);
    let nextLayout = getGeneratedLayout(projectId);

    if (shouldRebuildKoreanDraft(nextDraft)) {
      nextDraft = buildKoreanDraftHtml(projectId, input, extracts, settings);
      saveKoreanDraftHtml(projectId, nextDraft);
    }
    nextDraftLayout = prepareEditableLayout(buildLayoutDocumentFromHtml(nextDraft, "ko-KR"));

    if (shouldRebuildForSettings(nextLocalized, context.locale)) {
      nextLocalized = buildGeneratedHtml(
        projectId,
        input,
        extracts,
        settings,
        nextDraft
      );
    }

    const localizedHash = createLayoutDocumentHash(nextLocalized);
    if (!nextLayout || nextLayout.sourceHash !== localizedHash) {
      nextLayout = buildLayoutDocumentFromHtml(nextLocalized, context.locale);
    }

    const { html: renderedDraftHtml } = syncDraftDocument(nextDraftLayout, false);
    const { html: renderedHtml } = syncLocalizedDocument(nextLayout);

    setDraftHtml(renderedDraftHtml);
    setHeadlineVariants(buildHeadlineVariants(settings, getFirstHeading(renderedHtml)));
    setExpertPlan(buildExpertOrchestrationPlan(settings, input, extracts, context));
    setCompetitorReferences(competitorExtracts);
    setCompetitorImages(getCompetitorImageUrls(input, extracts, 6));
    const firstLayoutImage =
      nextLayout.sections
        .flatMap((section) => section.blocks)
        .find((block) => block.kind === "image")?.src || firstImage;
    setImageStudioSource(firstLayoutImage);
    setSelectedHeadline(0);
  }, [projectId, syncDraftDocument, syncLocalizedDocument]);

  useEffect(() => {
    const activeLayout = stage === "draft" ? draftLayout : localizedLayout;
    if (!activeLayout) return;
    const firstLayoutImage = activeLayout.sections
      .flatMap((section) => section.blocks)
      .find((block) => block.kind === "image");
    if (firstLayoutImage?.src) {
      setImageStudioSource(firstLayoutImage.src);
    }
  }, [draftLayout, localizedLayout, stage]);

  const activeLayout = stage === "draft" ? draftLayout : localizedLayout;

  const stats = useMemo(
    () => ({
      text: activeHtml.replace(/<[^>]*>/g, "").length,
      images: activeLayout
        ? activeLayout.sections.reduce(
            (count, section) =>
              count + section.blocks.filter((block) => block.kind === "image").length,
            0
          )
        : (activeHtml.match(/<img/g) || []).length,
      sections: activeLayout ? activeLayout.sections.length : (activeHtml.match(/<section/g) || []).length,
    }),
    [activeHtml, activeLayout]
  );

  const handleStageChange = (nextStage: EditorStage) => {
    if (nextStage === "localized") {
      buildLocalizedNow();
    }
    setStage(nextStage);
  };

  const handleSave = async () => {
    if (stage === "draft") {
      const result = buildLocalizedNow();
      const finalHtml = await buildOutputHtml(result.layout);
      if (runDetailQualityGate(finalHtml, result.layout.locale, true).blocked) {
        return;
      }
      saveToServer(finalHtml);
      setStage("localized");
      return;
    }

    const finalHtml = await buildOutputHtml(localizedLayout);
    if (runDetailQualityGate(finalHtml, localizedLayout?.locale, true).blocked) {
      return;
    }
    saveToServer(finalHtml);
  };

  const handleHeadlineSelect = (index: number) => {
    const headline = headlineVariants[index];
    if (!headline) return;

    setSelectedHeadline(index);
    const settings = getKexportSettings();
    const context = getLocalizedContext(settings);
    const baseLayout =
      localizedLayout || buildLayoutDocumentFromHtml(localizedHtml, context.locale);
    syncLocalizedDocument(updateFirstHeadingInLayout(baseLayout, headline));
    setStage("localized");
  };

  const handleRegenerate = () => {
    const { html: nextLocalized } = buildLocalizedNow();
    const settings = getKexportSettings();
    setHeadlineVariants(buildHeadlineVariants(settings, getFirstHeading(nextLocalized)));
    setStage("localized");
  };

  const handleImageSave = async ({
    blob,
    previewUrl,
    destination,
  }: {
    blob: Blob;
    previewUrl: string;
    destination?: "draft" | "localized";
  }) => {
    if (destination === "draft" || stage === "draft") {
      const baseLayout = draftLayout || buildLayoutDocumentFromHtml(draftHtml, "ko-KR");
      let imageSource = previewUrl;
      try {
        const savedAsset = await saveEditorImageAsset(projectId, blob);
        imageSource = savedAsset.ref;
      } catch {
        imageSource = previewUrl;
      }

      syncDraftDocument(appendImageBlockToLayout(baseLayout, imageSource));
      setImageStudioSource(previewUrl);
      setStage("draft");
      return;
    }

    const settings = getKexportSettings();
    const context = getLocalizedContext(settings);
    const baseLayout =
      localizedLayout || buildLayoutDocumentFromHtml(localizedHtml, context.locale);
    let imageSource = previewUrl;
    try {
      const savedAsset = await saveEditorImageAsset(projectId, blob);
      imageSource = savedAsset.ref;
    } catch {
      imageSource = previewUrl;
    }

    syncLocalizedDocument(appendImageBlockToLayout(baseLayout, imageSource));
    setImageStudioSource(previewUrl);
    setStage("localized");
  };

  const handleImageRegenerate = useCallback(
    async ({
      section,
      block,
      resolvedSrc,
      overlayText,
    }: {
      section: LayoutSection;
      block: LayoutImageBlock;
      resolvedSrc: string;
      overlayText: string;
    }) => {
      setImageGenerationNotice("선택한 이미지와 오버레이 문구로 AI 광고 이미지를 재생성하는 중입니다...");

      try {
        const settings = getKexportSettings();
        const context = getLocalizedContext(settings);
        const input = getProjectInput(projectId, settings);
        const targetMarket =
          stage === "draft" ? "Korea draft review" : context.market || settings.projectDefaults.countryName;
        const targetLanguage =
          stage === "draft" ? "Korean" : context.language || settings.projectDefaults.contentLanguage;
        const targetCategory =
          context.category || settings.projectDefaults.subcategories[0] || settings.projectDefaults.categoryName;
        let productName =
          compactText(input.brief.productName || "") ||
          compactText(input.brief.keySpecs || "") ||
          settings.brandGuide.brandName;
        if (stage !== "draft" && hasKoreanText(productName)) {
          productName = `${settings.brandGuide.brandName} ${targetCategory}`;
        }
        const prompt = buildImageRegenerationPrompt({
          stage,
          section,
          block,
          overlayText,
          market: targetMarket,
          language: targetLanguage,
          category: targetCategory,
          productName,
          brandName: settings.brandGuide.brandName,
          tone: settings.brandGuide.tone,
          imagePromptGuide: settings.ai.imagePromptGuide,
        });

        const payload = new FormData();
        payload.append("prompt", prompt);
        payload.append("size", "1024x1536");
        payload.append("quality", settings.ai.imageQuality);

        const localBlob = await fetchLocalImageBlob(resolvedSrc);
        if (localBlob) {
          payload.append("sourceImage", localBlob, "reference-image.png");
        } else if (/^https?:\/\//i.test(resolvedSrc)) {
          payload.append("sourceImageUrl", resolvedSrc);
        }

        const response = await fetch("/api/ai-images", {
          method: "POST",
          body: payload,
        });
        const result = (await response.json().catch(() => null)) as {
          imageBase64?: string;
          mimeType?: string;
          message?: string;
        } | null;

        if (!response.ok || !result?.imageBase64) {
          throw new Error(result?.message || "AI image regeneration failed.");
        }

        const mimeType = result.mimeType || "image/png";
        const blob = base64ToBlob(result.imageBase64, mimeType);
        const previewUrl = await blobToDataUrl(blob);
        let imageSource = previewUrl;

        try {
          const savedAsset = await saveEditorImageAsset(projectId, blob);
          imageSource = savedAsset.ref;
        } catch {
          imageSource = previewUrl;
        }

        if (stage === "draft") {
          const baseLayout = draftLayout || buildLayoutDocumentFromHtml(draftHtml, "ko-KR");
          syncDraftDocument(
            appendImageBlockToLayout(baseLayout, imageSource, "AI regenerated Korean advertising image")
          );
          setStage("draft");
        } else {
          const baseLayout =
            localizedLayout || buildLayoutDocumentFromHtml(localizedHtml, context.locale);
          syncLocalizedDocument(
            appendImageBlockToLayout(baseLayout, imageSource, "AI regenerated localized advertising image")
          );
          setStage("localized");
        }

        setImageStudioSource(previewUrl);
        setImageGenerationNotice("AI 재생성 이미지가 상세페이지 아래에 자동 추가되었습니다.");
      } catch (error) {
        setImageGenerationNotice(
          error instanceof Error
            ? `AI 이미지 재생성 실패: ${error.message}`
            : "AI 이미지 재생성에 실패했습니다."
        );
      }
    },
    [
      draftHtml,
      draftLayout,
      localizedHtml,
      localizedLayout,
      projectId,
      stage,
      syncDraftDocument,
      syncLocalizedDocument,
    ]
  );

  return (
    <div className="animate-fade-in -m-6 flex min-h-[620px] flex-col overflow-hidden" style={{ height: "calc(100vh - 148px)" }}>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-surface-50/80 px-4 py-2 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/[0.08] bg-surface-100/50 p-0.5">
            <button
              onClick={() => handleStageChange("draft")}
              className={clsx(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                stage === "draft"
                  ? "bg-brand-500/15 text-brand-400"
                  : "text-gray-500 hover:text-gray-300"
              )}
            >
              <Edit3 className="h-3.5 w-3.5" />
              1 한글 초안 편집
            </button>
            <button
              onClick={() => handleStageChange("localized")}
              className={clsx(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                stage === "localized"
                  ? "bg-brand-500/15 text-brand-400"
                  : "text-gray-500 hover:text-gray-300"
              )}
            >
              <Languages className="h-3.5 w-3.5" />
              2 현지화 직접 편집/저장
            </button>
          </div>

          <span className="ml-2 text-xs text-gray-600">
            {stage === "draft"
              ? "한글로 수정한 뒤 2단계에서 최종 언어로 변환합니다"
              : "이 화면에서 바로 고친 내용이 저장/내보내기 기준 최종본입니다"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-1.5 text-xs font-medium text-gray-400 hover:bg-surface-200/50 hover:text-white"
          >
            <Save className="h-3.5 w-3.5" />
            저장
          </button>
          <button
            onClick={() => setImageStudioOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 px-3 py-1.5 text-xs font-medium text-brand-300 hover:bg-brand-500/20"
          >
            <Edit3 className="h-3.5 w-3.5" />
            이미지 레이어 편집
          </button>
          <button
            onClick={async () => {
            if (stage === "draft") {
              const result = buildLocalizedNow();
              const finalHtml = await buildOutputHtml(result.layout);
              if (runDetailQualityGate(finalHtml, result.layout.locale, true).blocked) {
                return;
              }
              setExportHtml(finalHtml);
            } else {
              const finalHtml = await buildOutputHtml(localizedLayout);
              if (runDetailQualityGate(finalHtml, localizedLayout?.locale, true).blocked) {
                return;
              }
              setExportHtml(finalHtml);
              saveToServer(finalHtml);
            }
              setExportOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg gradient-bg px-4 py-1.5 text-xs font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            내보내기
          </button>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/[0.06] hover:text-white"
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-hidden">
          {stage === "draft" ? (
            draftLayout ? (
              <DevicePreview
                document={draftLayout}
                editable
                onChange={(nextDocument) => {
                  syncDraftDocument(nextDocument);
                }}
                onRegenerateImage={handleImageRegenerate}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                한글 초안 레이아웃을 불러오는 중입니다.
              </div>
            )
          ) : localizedLayout ? (
            <DevicePreview
              document={localizedLayout}
              editable
              onChange={(nextDocument) => {
                syncLocalizedDocument(nextDocument);
              }}
              onRegenerateImage={handleImageRegenerate}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              현지화 레이아웃을 불러오는 중입니다.
            </div>
          )}
        </div>

        {sidebarOpen && (
          <div className="w-80 shrink-0 animate-slide-in-right overflow-y-auto border-l border-white/[0.06] bg-surface-50/50 p-4 space-y-4">
            <div className="glass-card p-4">
              <div className="flex items-center gap-2 mb-3">
                {stage === "draft" ? (
                  <Edit3 className="h-4 w-4 text-brand-400" />
                ) : (
                  <Eye className="h-4 w-4 text-brand-400" />
                )}
                <h3 className="text-sm font-semibold text-white">
                  {stage === "draft" ? "현재 단계: 한글 초안" : "현재 단계: 최종 현지화본"}
                </h3>
              </div>
              <p className="text-xs leading-5 text-gray-500">
                {stage === "draft"
                  ? "담당자는 이 화면에서 한글로 효능, 장점, 광고 문구를 다듬습니다. 외국어 편집은 다음 단계에서 자동 반영합니다."
                  : "이 화면이 최종 하이브리드 레이아웃 편집기입니다. 문구는 화면 안에서 직접 입력하고, 블록은 이동 핸들과 모서리 핸들로 재배치·크기 조절하며, 선택한 섹션은 레이아웃 패널에서 세로·컬럼·그리드와 비율·간격까지 조정합니다. 저장은 레이아웃 JSON과 렌더 HTML을 함께 유지하고, 편집 이미지 원본은 IndexedDB에 보관합니다."}
              </p>
              {qualityGateNotice && (
                <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs leading-5 text-rose-100">
                  {qualityGateNotice}
                </pre>
              )}
              {stage === "draft" && (
                <button
                  onClick={() => handleStageChange("localized")}
                  className="mt-3 w-full rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2 text-sm font-medium text-brand-300 transition-all hover:bg-brand-500/20"
                >
                  최종 언어로 변환해서 보기
                </button>
              )}
            </div>

            {stage === "localized" && expertPlan && (
              <ExpertOrchestrationPanel plan={expertPlan} />
            )}

            {stage === "localized" && (
              <HeadlineVariants
                variants={headlineVariants}
                selected={selectedHeadline}
                onSelect={handleHeadlineSelect}
                onRegenerate={handleRegenerate}
              />
            )}

            <div className="glass-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Edit3 className="h-4 w-4 text-brand-400" />
                <h3 className="text-sm font-semibold text-white">이미지 레이어 편집</h3>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                페이지 문구와 스타일은 가운데 미리보기 화면에서 바로 고칩니다. 이 도구는 이미지 자르기, 레이어, PNG 저장처럼 이미지 자체를 손볼 때만 사용합니다.
              </p>
              <button
                onClick={() => setImageStudioOpen(true)}
                className="w-full rounded-xl border border-brand-500/30 bg-brand-500/10 px-4 py-2 text-sm font-medium text-brand-300 transition-all hover:bg-brand-500/20"
              >
                현재 제품 이미지 레이어 편집
              </button>
              {imageGenerationNotice && (
                <p className="mt-3 rounded-xl border border-purple-500/20 bg-purple-500/10 px-3 py-2 text-xs leading-5 text-purple-100">
                  {imageGenerationNotice}
                </p>
              )}
            </div>

            {competitorReferences.length > 0 && (
              <div className="glass-card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Eye className="h-4 w-4 text-amber-300" />
                  <h3 className="text-sm font-semibold text-white">경쟁사 참고 패널</h3>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  경쟁사 이미지는 분석 참고용으로만 보입니다. 본문 후보에는 섞이지 않습니다.
                </p>
                <div className="space-y-3">
                  {competitorReferences.slice(0, 3).map((extract) => (
                    <div
                      key={extract.url}
                      className="rounded-xl border border-white/[0.08] bg-surface-200/30 p-3"
                    >
                      <p className="text-xs font-semibold text-gray-200">
                        {extract.title || extract.host}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-500">{extract.host}</p>
                    </div>
                  ))}
                  {competitorImages.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {competitorImages.map((src, index) => (
                        <div
                          key={`${src}-${index}`}
                          className="overflow-hidden rounded-xl border border-white/[0.08] bg-surface-200/30"
                        >
                          <img
                            src={src}
                            alt={`Competitor reference ${index + 1}`}
                            className="h-28 w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="glass-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">현지화 재생성</h3>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                한글 초안을 저장하고 현재 국가, 언어, 카테고리, 톤 기준으로 최종본을 다시 만듭니다.
              </p>
              <button
                onClick={handleRegenerate}
                className="w-full rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm font-medium text-purple-400 transition-all hover:bg-purple-500/20"
              >
                최종본 다시 생성
              </button>
            </div>

            <div className="glass-card p-4">
              <h3 className="text-sm font-semibold text-white mb-3">콘텐츠 정보</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">글자 수</span>
                  <span className="text-gray-300">{stats.text}자</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">이미지</span>
                  <span className="text-gray-300">{stats.images}개</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">섹션</span>
                  <span className="text-gray-300">{stats.sections}개</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">버전</span>
                  <span className="text-brand-400 font-medium">v10-hybrid-layout-idb</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => {
          setExportOpen(false);
          setExportHtml("");
        }}
        html={exportHtml || localizedHtml}
        projectId={projectId}
        contentId="mock-content-id"
      />
      <ImageStudio
        open={imageStudioOpen}
        projectId={projectId}
        initialImageSrc={imageStudioSource}
        onClose={() => setImageStudioOpen(false)}
        onSave={handleImageSave}
      />
    </div>
  );
}
