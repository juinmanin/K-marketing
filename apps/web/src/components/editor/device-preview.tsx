"use client";

import {
  DragEvent as ReactDragEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Columns2,
  GripVertical,
  GripHorizontal,
  LayoutGrid,
  Monitor,
  Plus,
  Rows3,
  Sparkles,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import { clsx } from "clsx";
import {
  getEditorImageAssetObjectUrl,
  isEditorImageAssetRef,
} from "@/lib/editor-image-assets";
import {
  type LayoutBlock,
  cloneLayoutDocument,
  type LayoutDocument,
  type LayoutImageBlock,
  type LayoutImageOverlay,
  type LayoutMode,
  type LayoutSection,
  type LayoutTextBlock,
} from "@/lib/layout-document";

const DEVICES = [
  { id: "desktop", icon: Monitor, label: "데스크톱", width: "100%" },
  { id: "tablet", icon: Tablet, label: "태블릿", width: "768px" },
  { id: "mobile", icon: Smartphone, label: "모바일", width: "390px" },
] as const;

const NANUM_FONT_IMPORT =
  '@import url("https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&family=Nanum+Gothic:wght@400;700;800&family=Nanum+Gothic+Coding&family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Pen+Script&display=swap");';

const DEFAULT_NANUM_FONT = "'Nanum Gothic', 'Noto Sans KR', sans-serif";

const NANUM_FONT_OPTIONS = [
  { label: "기본", value: "" },
  { label: "나눔고딕", value: DEFAULT_NANUM_FONT },
  { label: "나눔명조", value: "'Nanum Myeongjo', serif" },
  { label: "나눔손글씨 붓", value: "'Nanum Brush Script', cursive" },
  { label: "나눔손글씨 펜", value: "'Nanum Pen Script', cursive" },
  { label: "나눔고딕코딩", value: "'Nanum Gothic Coding', monospace" },
] as const;

interface DevicePreviewProps {
  document: LayoutDocument;
  editable?: boolean;
  onChange?: (document: LayoutDocument) => void;
  onRegenerateImage?: (request: {
    section: LayoutSection;
    block: LayoutImageBlock;
    resolvedSrc: string;
    overlayText: string;
  }) => Promise<void> | void;
}

type ContextMenuState =
  | {
      x: number;
      y: number;
      kind: "text" | "image" | "section";
    }
  | null;

type ResizeState = {
  sectionId: string;
  blockId: string;
  kind: "text" | "image" | "overlay";
  overlayId?: string;
  startX: number;
  startY: number;
  startWidth: number;
  startFontSize: number;
  containerWidth: number;
} | null;

type OverlaySelectionState = {
  sectionId: string;
  imageId: string;
  overlayId: string;
} | null;

type OverlayDragState = {
  sectionId: string;
  imageId: string;
  overlayId: string;
  startX: number;
  startY: number;
  startLeft: number;
  startTop: number;
  containerWidth: number;
  containerHeight: number;
} | null;

type DraggedBlockState = {
  sectionId: string;
  blockId: string;
} | null;

type DropTargetState = {
  sectionId: string;
  index: number;
} | null;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function hasProblemImageSource(src: string | null) {
  const lower = (src || "").toLowerCase();
  if (isEditorImageAssetRef(src)) return false;

  return (
    !lower ||
    /\.(svg|ico)(\?|#|$)/.test(lower) ||
    /favicon|logo|icon|sprite|placeholder|blank|loading|spinner|avatar|profile|pixel|1x1|noimage|default-image|dummy/.test(
      lower
    )
  );
}

function blockDisplayTag(tag: LayoutTextBlock["tag"]) {
  if (tag === "h1" || tag === "h2" || tag === "h3") return tag;
  if (tag === "a") return "a";
  return "p";
}

function getDefaultFontSize(block: LayoutTextBlock) {
  if (block.fontSize) return block.fontSize;
  if (block.tag === "h1") return 42;
  if (block.tag === "h2") return 26;
  if (block.tag === "h3") return 22;
  if (block.className?.includes("lead")) return 18;
  if (block.className?.includes("eyebrow")) return 13;
  return 16;
}

function getSectionStyle(section: LayoutSection) {
  const styles: React.CSSProperties = {
    position: "relative",
    borderRadius: 18,
    padding: 20,
    marginBottom: 28,
  };

  if (section.variant === "hero") {
    styles.background = "#f7f7ff";
    styles.borderLeft = `6px solid ${section.borderColor || "#6d5dfc"}`;
    styles.padding = 28;
  } else if (section.variant === "card") {
    styles.background = "#f8fafc";
    styles.border = "1px solid #e5e7eb";
  } else if (section.backgroundColor) {
    styles.background = section.backgroundColor;
  }

  if (section.backgroundColor) {
    styles.background = section.backgroundColor;
  }

  return styles;
}

function normalizeGap(section: LayoutSection) {
  const fallback = section.layout === "stack" ? 16 : section.layout === "columns" ? 18 : 16;
  return clamp(Math.round(section.gap || fallback), 8, 48);
}

function normalizeGridColumns(section: LayoutSection) {
  return clamp(Math.round(section.gridColumns || 2), 2, 4);
}

function normalizeColumnRatios(section: LayoutSection): [number, number] {
  const first = clamp(Math.round(section.columnRatios?.[0] || 50), 30, 70);
  return [first, 100 - first];
}

function getSectionGridStyle(section: LayoutSection): React.CSSProperties {
  const gap = normalizeGap(section);

  if (section.layout === "columns") {
    const [left, right] = normalizeColumnRatios(section);
    return {
      display: "grid",
      gridTemplateColumns: `minmax(0, ${left}fr) minmax(0, ${right}fr)`,
      gap,
      alignItems: "start",
    };
  }

  if (section.layout === "grid") {
    return {
      display: "grid",
      gridTemplateColumns: `repeat(${normalizeGridColumns(section)}, minmax(0, 1fr))`,
      gap,
      alignItems: "start",
    };
  }

  return {
    display: "flex",
    flexDirection: "column",
    gap,
  };
}

function textBlockWrapperStyle(block: LayoutTextBlock): React.CSSProperties {
  return {
    width: `${clamp(block.widthPercent || 100, 25, 100)}%`,
    minWidth: 0,
    position: "relative",
    alignSelf: "flex-start",
  };
}

function textBlockStyle(block: LayoutTextBlock): React.CSSProperties {
  const tag = blockDisplayTag(block.tag);
  const isAnchor = tag === "a";

  return {
    margin: 0,
    width: "100%",
    fontFamily: block.fontFamily || undefined,
    fontSize: getDefaultFontSize(block),
    color: block.color || (block.className?.includes("eyebrow") ? "#5346e8" : "#111827"),
    background: block.backgroundColor || "transparent",
    display: isAnchor ? "inline-block" : "block",
    borderRadius: isAnchor ? 999 : 10,
    padding: isAnchor ? "10px 18px" : block.backgroundColor ? "6px 10px" : undefined,
    fontWeight:
      tag === "h1" || tag === "h2" || tag === "h3" || isAnchor || block.className?.includes("eyebrow")
        ? 700
        : 400,
    textDecoration: "none",
    lineHeight: tag === "h1" || tag === "h2" || tag === "h3" ? 1.18 : 1.55,
    letterSpacing: 0,
    boxSizing: "border-box",
    whiteSpace: "pre-wrap",
  };
}

function imageBlockWrapperStyle(block: LayoutImageBlock): React.CSSProperties {
  return {
    position: "relative",
    width: `${clamp(block.widthPercent || 100, 20, 180)}%`,
    maxWidth: "100%",
    alignSelf: "flex-start",
  };
}

function imageStyle(block: LayoutImageBlock): React.CSSProperties {
  return {
    width: "100%",
    height: "auto",
    display: "block",
    objectFit: block.objectFit || "contain",
    borderRadius: block.borderRadius || 16,
    background: "#ffffff",
  };
}

function findSection(document: LayoutDocument, sectionId: string | null) {
  if (!sectionId) return null;
  return document.sections.find((section) => section.id === sectionId) || null;
}

function findTextBlock(document: LayoutDocument, blockId: string | null) {
  if (!blockId) return null;
  for (const section of document.sections) {
    const block = section.blocks.find(
      (item): item is LayoutTextBlock => item.kind === "text" && item.id === blockId
    );
    if (block) return { section, block };
  }
  return null;
}

function findImageBlock(document: LayoutDocument, blockId: string | null) {
  if (!blockId) return null;
  for (const section of document.sections) {
    const block = section.blocks.find(
      (item): item is LayoutImageBlock => item.kind === "image" && item.id === blockId
    );
    if (block) return { section, block };
  }
  return null;
}

function findImageOverlay(document: LayoutDocument, overlayId: string | null) {
  if (!overlayId) return null;
  for (const section of document.sections) {
    for (const block of section.blocks) {
      if (block.kind !== "image") continue;
      const overlay = block.overlays?.find((item) => item.id === overlayId);
      if (overlay) {
        return { section, block, overlay };
      }
    }
  }
  return null;
}

function getOverlayFontSize(overlay: LayoutImageOverlay) {
  return overlay.fontSize || 20;
}

function imageOverlayStyle(overlay: LayoutImageOverlay): React.CSSProperties {
  return {
    position: "absolute",
    left: `${clamp(overlay.xPercent || 8, 0, 90)}%`,
    top: `${clamp(overlay.yPercent || 8, 0, 90)}%`,
    width: `${clamp(overlay.widthPercent || 42, 20, 80)}%`,
    color: overlay.color || "#ffffff",
    background: overlay.backgroundColor || "rgba(15, 23, 42, 0.28)",
    fontFamily: overlay.fontFamily || DEFAULT_NANUM_FONT,
    fontSize: getOverlayFontSize(overlay),
    lineHeight: 1.28,
    fontWeight: 700,
    whiteSpace: "pre-wrap",
    borderRadius: 14,
    padding: "8px 12px",
    boxSizing: "border-box",
    boxShadow: "0 10px 28px rgba(15, 23, 42, 0.16)",
    backdropFilter: "blur(6px)",
  };
}

export function DevicePreview({
  document,
  editable = false,
  onChange,
  onRegenerateImage,
}: DevicePreviewProps) {
  const [device, setDevice] = useState<string>("desktop");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [selectedOverlay, setSelectedOverlay] = useState<OverlaySelectionState>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingOverlayId, setEditingOverlayId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, true>>({});
  const [resolvedImageSrcs, setResolvedImageSrcs] = useState<Record<string, string>>({});
  const [draggedBlock, setDraggedBlock] = useState<DraggedBlockState>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState>(null);
  const [regeneratingImageId, setRegeneratingImageId] = useState<string | null>(null);
  const resizeRef = useRef<ResizeState>(null);
  const overlayDragRef = useRef<OverlayDragState>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const overlayInputRef = useRef<HTMLTextAreaElement>(null);
  const current = DEVICES.find((item) => item.id === device) || DEVICES[0];

  const selectedSection = useMemo(
    () => findSection(document, selectedSectionId),
    [document, selectedSectionId]
  );
  const selectedText = useMemo(
    () => findTextBlock(document, selectedTextId),
    [document, selectedTextId]
  );
  const selectedImage = useMemo(
    () => findImageBlock(document, selectedImageId),
    [document, selectedImageId]
  );
  const selectedOverlayEntry = useMemo(
    () => findImageOverlay(document, selectedOverlay?.overlayId || null),
    [document, selectedOverlay]
  );

  const brokenCount = useMemo(() => {
    let count = 0;
    document.sections.forEach((section) => {
      section.blocks.forEach((block) => {
        if (block.kind !== "image") return;
        if (brokenImageIds[block.id] || hasProblemImageSource(block.src)) {
          count += 1;
        }
      });
    });
    return count;
  }, [brokenImageIds, document.sections]);

  const updateDocument = useCallback(
    (updater: (draft: LayoutDocument) => void) => {
      const draft = cloneLayoutDocument(document);
      updater(draft);
      onChange?.(draft);
    },
    [document, onChange]
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const markImageBroken = useCallback((blockId: string) => {
    setBrokenImageIds((currentBroken) => {
      if (currentBroken[blockId]) return currentBroken;
      return { ...currentBroken, [blockId]: true };
    });
  }, []);

  const selectSection = useCallback((sectionId: string) => {
    setSelectedSectionId(sectionId);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
  }, []);

  const selectText = useCallback((sectionId: string, blockId: string) => {
    setSelectedSectionId(sectionId);
    setSelectedTextId(blockId);
    setSelectedImageId(null);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
    setEditingTextId(blockId);
    setContextMenu(null);
  }, []);

  const selectImage = useCallback((sectionId: string, blockId: string) => {
    setSelectedSectionId(sectionId);
    setSelectedImageId(blockId);
    setSelectedTextId(null);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
    setEditingTextId(null);
    setContextMenu(null);
  }, []);

  const selectOverlay = useCallback(
    (sectionId: string, imageId: string, overlayId: string) => {
      setSelectedSectionId(sectionId);
      setSelectedImageId(imageId);
      setSelectedTextId(null);
      setSelectedOverlay({ sectionId, imageId, overlayId });
      setEditingTextId(null);
      setEditingOverlayId(overlayId);
      setContextMenu(null);
    },
    []
  );

  useEffect(() => {
    if (editingTextId && textInputRef.current) {
      textInputRef.current.focus();
      textInputRef.current.setSelectionRange(
        textInputRef.current.value.length,
        textInputRef.current.value.length
      );
    }
  }, [editingTextId]);

  useEffect(() => {
    if (editingOverlayId && overlayInputRef.current) {
      overlayInputRef.current.focus();
      overlayInputRef.current.setSelectionRange(
        overlayInputRef.current.value.length,
        overlayInputRef.current.value.length
      );
    }
  }, [editingOverlayId]);

  useEffect(() => {
    if (selectedSectionId && !findSection(document, selectedSectionId)) {
      setSelectedSectionId(null);
    }
    if (selectedTextId && !findTextBlock(document, selectedTextId)) {
      setSelectedTextId(null);
      setEditingTextId(null);
    }
    if (selectedImageId && !findImageBlock(document, selectedImageId)) {
      setSelectedImageId(null);
    }
    if (selectedOverlay?.overlayId && !findImageOverlay(document, selectedOverlay.overlayId)) {
      setSelectedOverlay(null);
      setEditingOverlayId(null);
    }
  }, [document, selectedImageId, selectedOverlay, selectedSectionId, selectedTextId]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];
    const assetSources = Array.from(
      new Set(
        document.sections
          .flatMap((section) => section.blocks)
          .filter((block): block is LayoutImageBlock => block.kind === "image")
          .map((block) => block.src)
          .filter((src) => isEditorImageAssetRef(src))
      )
    );

    if (assetSources.length === 0) {
      setResolvedImageSrcs({});
      return;
    }

    const resolveAssets = async () => {
      const entries = await Promise.all(
        assetSources.map(async (src) => {
          const resolved = await getEditorImageAssetObjectUrl(src);
          if (resolved?.startsWith("blob:")) {
            createdUrls.push(resolved);
          }
          return [src, resolved || ""] as const;
        })
      );

      if (!cancelled) {
        setResolvedImageSrcs(Object.fromEntries(entries));
      }
    };

    resolveAssets();

    return () => {
      cancelled = true;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [document.sections]);

  useEffect(() => {
    if (!contextMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && contextMenuRef.current?.contains(target)) return;
      setContextMenu(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContextMenu(null);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu]);

  const stopResize = useCallback(() => {
    window.removeEventListener("pointermove", handleResizeMove);
    window.removeEventListener("pointerup", handleResizeEnd);
    window.removeEventListener("pointercancel", handleResizeEnd);
    resizeRef.current = null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopOverlayDrag = useCallback(() => {
    window.removeEventListener("pointermove", handleOverlayDragMove);
    window.removeEventListener("pointerup", handleOverlayDragEnd);
    window.removeEventListener("pointercancel", handleOverlayDragEnd);
    overlayDragRef.current = null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResizeMove = useCallback(
    (event: PointerEvent) => {
      const activeResize = resizeRef.current;
      if (!activeResize) return;

      const dx = event.clientX - activeResize.startX;
      const dy = event.clientY - activeResize.startY;

      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === activeResize.sectionId);
        const block = section?.blocks.find((item) => item.id === activeResize.blockId);
        if (!section || !block) return;

        if (activeResize.kind === "overlay" && block.kind === "image") {
          const overlay = block.overlays?.find((item) => item.id === activeResize.overlayId);
          if (!overlay) return;
          const nextWidth =
            activeResize.startWidth +
            (dx / Math.max(activeResize.containerWidth, 1)) * 100;
          const nextFontSize = activeResize.startFontSize + dy * 0.14;
          overlay.widthPercent = clamp(Math.round(nextWidth), 20, 80);
          overlay.fontSize = clamp(Math.round(nextFontSize), 12, 72);
          return;
        }

        if (block.kind === "image") {
          const nextWidth =
            activeResize.startWidth +
            ((dx + dy * 0.5) / Math.max(activeResize.containerWidth, 1)) * 100;
          block.widthPercent = clamp(Math.round(nextWidth), 20, 180);
          return;
        }

        const nextWidth =
          activeResize.startWidth +
          (dx / Math.max(activeResize.containerWidth, 1)) * 100;
        const nextFontSize = activeResize.startFontSize + dy * 0.14;
        block.widthPercent = clamp(Math.round(nextWidth), 25, 100);
        block.fontSize = clamp(Math.round(nextFontSize), 12, 72);
      });
    },
    [updateDocument]
  );

  const handleOverlayDragMove = useCallback(
    (event: PointerEvent) => {
      const activeDrag = overlayDragRef.current;
      if (!activeDrag) return;

      const dx = event.clientX - activeDrag.startX;
      const dy = event.clientY - activeDrag.startY;

      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === activeDrag.sectionId);
        const block = section?.blocks.find(
          (item): item is LayoutImageBlock => item.kind === "image" && item.id === activeDrag.imageId
        );
        const overlay = block?.overlays?.find((item) => item.id === activeDrag.overlayId);
        if (!section || !block || !overlay) return;

        const nextLeft =
          activeDrag.startLeft + (dx / Math.max(activeDrag.containerWidth, 1)) * 100;
        const nextTop =
          activeDrag.startTop + (dy / Math.max(activeDrag.containerHeight, 1)) * 100;
        overlay.xPercent = clamp(Math.round(nextLeft), 0, 90);
        overlay.yPercent = clamp(Math.round(nextTop), 0, 90);
      });
    },
    [updateDocument]
  );

  const handleOverlayDragEnd = useCallback(() => {
    stopOverlayDrag();
  }, [stopOverlayDrag]);

  const handleResizeEnd = useCallback(() => {
    stopResize();
  }, [stopResize]);

  const startResize = useCallback(
    (
      event: ReactPointerEvent<HTMLButtonElement>,
      sectionId: string,
      block: LayoutBlock
    ) => {
      const container = event.currentTarget.parentElement?.parentElement;
      const containerWidth = container?.getBoundingClientRect().width || 680;
      resizeRef.current = {
        sectionId,
        blockId: block.id,
        kind: block.kind,
        startX: event.clientX,
        startY: event.clientY,
        startWidth: block.widthPercent || 100,
        startFontSize: block.kind === "text" ? getDefaultFontSize(block) : 16,
        containerWidth,
      };

      event.preventDefault();
      event.stopPropagation();
      window.addEventListener("pointermove", handleResizeMove);
      window.addEventListener("pointerup", handleResizeEnd);
      window.addEventListener("pointercancel", handleResizeEnd);
    },
    [handleResizeEnd, handleResizeMove]
  );

  const startOverlayResize = useCallback(
    (
      event: ReactPointerEvent<HTMLButtonElement>,
      sectionId: string,
      imageId: string,
      overlay: LayoutImageOverlay
    ) => {
      const container = event.currentTarget.parentElement?.parentElement;
      const containerWidth = container?.getBoundingClientRect().width || 680;
      resizeRef.current = {
        sectionId,
        blockId: imageId,
        overlayId: overlay.id,
        kind: "overlay",
        startX: event.clientX,
        startY: event.clientY,
        startWidth: overlay.widthPercent || 42,
        startFontSize: getOverlayFontSize(overlay),
        containerWidth,
      };

      event.preventDefault();
      event.stopPropagation();
      window.addEventListener("pointermove", handleResizeMove);
      window.addEventListener("pointerup", handleResizeEnd);
      window.addEventListener("pointercancel", handleResizeEnd);
    },
    [handleResizeEnd, handleResizeMove]
  );

  const startOverlayDrag = useCallback(
    (
      event: ReactPointerEvent<HTMLButtonElement>,
      sectionId: string,
      imageId: string,
      overlay: LayoutImageOverlay
    ) => {
      const container = event.currentTarget.parentElement?.parentElement;
      const bounds = container?.getBoundingClientRect();
      overlayDragRef.current = {
        sectionId,
        imageId,
        overlayId: overlay.id,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: overlay.xPercent || 8,
        startTop: overlay.yPercent || 8,
        containerWidth: bounds?.width || 680,
        containerHeight: bounds?.height || 420,
      };

      event.preventDefault();
      event.stopPropagation();
      window.addEventListener("pointermove", handleOverlayDragMove);
      window.addEventListener("pointerup", handleOverlayDragEnd);
      window.addEventListener("pointercancel", handleOverlayDragEnd);
    },
    [handleOverlayDragEnd, handleOverlayDragMove]
  );

  useEffect(() => {
    return () => {
      stopResize();
      stopOverlayDrag();
    };
  }, [stopOverlayDrag, stopResize]);

  const updateTextContent = useCallback(
    (blockId: string, value: string) => {
      updateDocument((draft) => {
        for (const section of draft.sections) {
          const block = section.blocks.find(
            (item): item is LayoutTextBlock => item.kind === "text" && item.id === blockId
          );
          if (block) {
            block.text = value;
            return;
          }
        }
      });
    },
    [updateDocument]
  );

  const addOverlayToSelectedImage = useCallback(() => {
    if (!selectedImageId || !selectedSectionId) return;
    const overlayId = `overlay-${Math.random().toString(36).slice(2, 10)}`;
    updateDocument((draft) => {
      const section = draft.sections.find((item) => item.id === selectedSectionId);
      const block = section?.blocks.find(
        (item): item is LayoutImageBlock => item.kind === "image" && item.id === selectedImageId
      );
      if (!section || !block) return;
      block.overlays = [
        ...(block.overlays || []),
        {
          id: overlayId,
          label: "오버레이 문구",
          text: "핵심 문구를 입력하세요",
          xPercent: 8,
          yPercent: 8,
          widthPercent: 42,
          fontSize: 20,
          fontFamily: DEFAULT_NANUM_FONT,
          color: "#ffffff",
          backgroundColor: "rgba(15, 23, 42, 0.28)",
        },
      ];
    });
    selectOverlay(selectedSectionId, selectedImageId, overlayId);
  }, [selectedImageId, selectedSectionId, selectOverlay, updateDocument]);

  const addCoverToSelectedImage = useCallback(() => {
    if (!selectedImageId || !selectedSectionId) return;
    const overlayId = `cover-${Math.random().toString(36).slice(2, 10)}`;
    updateDocument((draft) => {
      const section = draft.sections.find((item) => item.id === selectedSectionId);
      const block = section?.blocks.find(
        (item): item is LayoutImageBlock => item.kind === "image" && item.id === selectedImageId
      );
      if (!section || !block) return;
      block.overlays = [
        ...(block.overlays || []),
        {
          id: overlayId,
          label: "가림/배경",
          text: "",
          xPercent: 8,
          yPercent: 8,
          widthPercent: 42,
          fontSize: 18,
          fontFamily: DEFAULT_NANUM_FONT,
          color: "#111827",
          backgroundColor: "rgba(255, 255, 255, 0.92)",
        },
      ];
    });
    selectOverlay(selectedSectionId, selectedImageId, overlayId);
  }, [selectedImageId, selectedSectionId, selectOverlay, updateDocument]);

  const addTextBlockToSection = useCallback(
    (sectionId: string, withBackground = false) => {
      const blockId = `text-${Math.random().toString(36).slice(2, 10)}`;
      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (!section) return;
        section.blocks.push({
          id: blockId,
          kind: "text",
          tag: "p",
          label: withBackground ? "배경 문구" : "추가 문구",
          text: withBackground ? "새 배경 문구를 입력하세요" : "새 문구를 입력하세요",
          widthPercent: section.variant === "hero" ? 48 : 72,
          fontSize: withBackground ? 18 : 16,
          fontFamily: DEFAULT_NANUM_FONT,
          color: "#111827",
          backgroundColor: withBackground ? "rgba(255, 255, 255, 0.82)" : undefined,
        });
      });
      setSelectedSectionId(sectionId);
      setSelectedTextId(blockId);
      setSelectedImageId(null);
      setSelectedOverlay(null);
      setEditingOverlayId(null);
      setEditingTextId(blockId);
      setContextMenu(null);
    },
    [updateDocument]
  );

  const regenerateImageBlock = useCallback(
    async (section: LayoutSection, block: LayoutImageBlock, resolvedSrc: string) => {
      if (!onRegenerateImage || !resolvedSrc || regeneratingImageId) return;

      const overlayText = (block.overlays || [])
        .map((overlay) => compactText(overlay.text))
        .filter(Boolean)
        .join("\n");

      setRegeneratingImageId(block.id);
      try {
        await onRegenerateImage({
          section,
          block,
          resolvedSrc,
          overlayText,
        });
      } finally {
        setRegeneratingImageId(null);
      }
    },
    [onRegenerateImage, regeneratingImageId]
  );

  const updateOverlayContent = useCallback(
    (overlayId: string, value: string) => {
      updateDocument((draft) => {
        for (const section of draft.sections) {
          for (const block of section.blocks) {
            if (block.kind !== "image") continue;
            const overlay = block.overlays?.find((item) => item.id === overlayId);
            if (overlay) {
              overlay.text = value;
              return;
            }
          }
        }
      });
    },
    [updateDocument]
  );

  const applySelectedOverlayStyle = useCallback(
    (
      changes: Partial<
        Pick<
          LayoutImageOverlay,
          "color" | "backgroundColor" | "fontSize" | "widthPercent" | "fontFamily"
        >
      >
    ) => {
      if (!selectedOverlay?.overlayId) return;
      updateDocument((draft) => {
        for (const section of draft.sections) {
          for (const block of section.blocks) {
            if (block.kind !== "image") continue;
            const overlay = block.overlays?.find((item) => item.id === selectedOverlay.overlayId);
            if (overlay) {
              Object.assign(overlay, changes);
              return;
            }
          }
        }
      });
    },
    [selectedOverlay, updateDocument]
  );

  const deleteSelectedOverlay = useCallback(() => {
    if (!selectedOverlay?.overlayId) return;
    updateDocument((draft) => {
      for (const section of draft.sections) {
        for (const block of section.blocks) {
          if (block.kind !== "image") continue;
          block.overlays = (block.overlays || []).filter(
            (overlay) => overlay.id !== selectedOverlay.overlayId
          );
        }
      }
    });
    setSelectedOverlay(null);
    setEditingOverlayId(null);
  }, [selectedOverlay, updateDocument]);

  const applySelectedTextStyle = useCallback(
    (
      changes: Partial<Pick<LayoutTextBlock, "color" | "backgroundColor" | "fontSize" | "fontFamily">>
    ) => {
      if (!selectedTextId) return;

      updateDocument((draft) => {
        for (const section of draft.sections) {
          const block = section.blocks.find(
            (item): item is LayoutTextBlock => item.kind === "text" && item.id === selectedTextId
          );
          if (block) {
            Object.assign(block, changes);
            return;
          }
        }
      });
    },
    [selectedTextId, updateDocument]
  );

  const clearSelectedTextStyles = useCallback(() => {
    if (!selectedTextId) return;
    updateDocument((draft) => {
      for (const section of draft.sections) {
        const block = section.blocks.find(
          (item): item is LayoutTextBlock => item.kind === "text" && item.id === selectedTextId
        );
        if (block) {
          delete block.color;
          delete block.backgroundColor;
          delete block.fontSize;
          delete block.fontFamily;
          return;
        }
      }
    });
  }, [selectedTextId, updateDocument]);

  const deleteSelectedText = useCallback(() => {
    if (!selectedTextId) return;
    updateDocument((draft) => {
      draft.sections = draft.sections
        .map((section) => ({
          ...section,
          blocks: section.blocks.filter((block) => block.id !== selectedTextId),
        }))
        .filter((section) => section.blocks.length > 0);
    });
    setSelectedTextId(null);
    setEditingTextId(null);
    closeContextMenu();
  }, [closeContextMenu, selectedTextId, updateDocument]);

  const deleteSelectedImage = useCallback(() => {
    if (!selectedImageId) return;
    updateDocument((draft) => {
      draft.sections = draft.sections
        .map((section) => ({
          ...section,
          blocks: section.blocks.filter((block) => block.id !== selectedImageId),
        }))
        .filter((section) => section.blocks.length > 0);
    });
    setSelectedImageId(null);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
    closeContextMenu();
  }, [closeContextMenu, selectedImageId, updateDocument]);

  const deleteBrokenImages = useCallback(() => {
    updateDocument((draft) => {
      draft.sections = draft.sections
        .map((section) => ({
          ...section,
          blocks: section.blocks.filter((block) => {
            if (block.kind !== "image") return true;
            return !(brokenImageIds[block.id] || hasProblemImageSource(block.src));
          }),
        }))
        .filter((section) => section.blocks.length > 0);
    });
    setSelectedImageId(null);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
  }, [brokenImageIds, updateDocument]);

  const deleteSelectedSection = useCallback(() => {
    if (!selectedSectionId) return;
    updateDocument((draft) => {
      draft.sections = draft.sections.filter((section) => section.id !== selectedSectionId);
    });
    setSelectedSectionId(null);
    setSelectedTextId(null);
    setSelectedImageId(null);
    setSelectedOverlay(null);
    setEditingOverlayId(null);
    setEditingTextId(null);
    closeContextMenu();
  }, [closeContextMenu, selectedSectionId, updateDocument]);

  useEffect(() => {
    if (!editable) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key !== "Delete" && event.key !== "Backspace") return;

      if (selectedOverlay?.overlayId) {
        event.preventDefault();
        deleteSelectedOverlay();
        return;
      }
      if (selectedTextId) {
        event.preventDefault();
        deleteSelectedText();
        return;
      }
      if (selectedImageId) {
        event.preventDefault();
        deleteSelectedImage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    deleteSelectedImage,
    deleteSelectedOverlay,
    deleteSelectedText,
    editable,
    selectedImageId,
    selectedOverlay,
    selectedTextId,
  ]);

  const updateSectionLayout = useCallback(
    (layout: LayoutMode) => {
      if (!selectedSectionId) return;
      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === selectedSectionId);
        if (section) {
          section.layout = layout;
        }
      });
    },
    [selectedSectionId, updateDocument]
  );

  const moveSection = useCallback(
    (direction: -1 | 1) => {
      if (!selectedSectionId) return;
      updateDocument((draft) => {
        const index = draft.sections.findIndex((section) => section.id === selectedSectionId);
        if (index < 0) return;
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= draft.sections.length) return;
        const [section] = draft.sections.splice(index, 1);
        draft.sections.splice(nextIndex, 0, section);
      });
    },
    [selectedSectionId, updateDocument]
  );

  const updateSectionSettings = useCallback(
    (changes: Partial<Pick<LayoutSection, "gap" | "gridColumns" | "columnRatios">>) => {
      if (!selectedSectionId) return;
      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === selectedSectionId);
        if (!section) return;
        Object.assign(section, changes);
      });
    },
    [selectedSectionId, updateDocument]
  );

  const applySectionStyle = useCallback(
    (sectionId: string, changes: Partial<Pick<LayoutSection, "backgroundColor" | "borderColor">>) => {
      updateDocument((draft) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (section) {
          Object.assign(section, changes);
        }
      });
    },
    [updateDocument]
  );

  const moveBlock = useCallback(
    (sourceSectionId: string, blockId: string, targetSectionId: string, targetIndex: number) => {
      updateDocument((draft) => {
        const sourceSection = draft.sections.find((section) => section.id === sourceSectionId);
        const targetSection = draft.sections.find((section) => section.id === targetSectionId);
        if (!sourceSection || !targetSection) return;

        const sourceIndex = sourceSection.blocks.findIndex((block) => block.id === blockId);
        if (sourceIndex < 0) return;

        const [block] = sourceSection.blocks.splice(sourceIndex, 1);
        let insertIndex = clamp(targetIndex, 0, targetSection.blocks.length);
        if (sourceSectionId === targetSectionId && sourceIndex < insertIndex) {
          insertIndex -= 1;
        }
        targetSection.blocks.splice(insertIndex, 0, block);
        draft.sections = draft.sections.filter((section) => section.blocks.length > 0);
      });

      setSelectedSectionId(targetSectionId);
    },
    [updateDocument]
  );

  const beginBlockDrag = useCallback(
    (
      event: ReactDragEvent<HTMLElement>,
      sectionId: string,
      blockId: string,
      kind: LayoutBlock["kind"]
    ) => {
      setDraggedBlock({ sectionId, blockId });
      setDropTarget(null);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", blockId);
      if (kind === "text") {
        selectText(sectionId, blockId);
      } else {
        selectImage(sectionId, blockId);
      }
    },
    [selectImage, selectText]
  );

  const handleBlockDragOver = useCallback(
    (
      event: ReactDragEvent<HTMLElement>,
      sectionId: string,
      blockIndex: number
    ) => {
      if (!draggedBlock) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      const rect = event.currentTarget.getBoundingClientRect();
      const horizontal = rect.width > rect.height * 1.35;
      const insertIndex = horizontal
        ? event.clientX < rect.left + rect.width / 2
          ? blockIndex
          : blockIndex + 1
        : event.clientY < rect.top + rect.height / 2
          ? blockIndex
          : blockIndex + 1;
      setDropTarget({ sectionId, index: insertIndex });
    },
    [draggedBlock]
  );

  const handleSectionDragOver = useCallback(
    (event: ReactDragEvent<HTMLElement>, sectionId: string, blockCount: number) => {
      if (!draggedBlock) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setDropTarget({ sectionId, index: blockCount });
    },
    [draggedBlock]
  );

  const handleBlockDrop = useCallback(
    (event: ReactDragEvent<HTMLElement>, sectionId: string, fallbackIndex: number) => {
      if (!draggedBlock) return;
      event.preventDefault();
      const targetIndex =
        dropTarget?.sectionId === sectionId ? dropTarget.index : fallbackIndex;
      moveBlock(draggedBlock.sectionId, draggedBlock.blockId, sectionId, targetIndex);
      setDraggedBlock(null);
      setDropTarget(null);
    },
    [draggedBlock, dropTarget, moveBlock]
  );

  const handleBlockDragEnd = useCallback(() => {
    setDraggedBlock(null);
    setDropTarget(null);
  }, []);

  const adjustSelectedTextFont = useCallback(
    (delta: number) => {
      if (!selectedText?.block) return;
      applySelectedTextStyle({
        fontSize: clamp(getDefaultFontSize(selectedText.block) + delta, 12, 72),
      });
    },
    [applySelectedTextStyle, selectedText]
  );

  const adjustSelectedImageWidth = useCallback(
    (delta: number) => {
      if (!selectedImageId) return;
      updateDocument((draft) => {
        for (const section of draft.sections) {
          const block = section.blocks.find(
            (item): item is LayoutImageBlock => item.kind === "image" && item.id === selectedImageId
          );
          if (block) {
            block.widthPercent = clamp((block.widthPercent || 100) + delta, 20, 180);
            return;
          }
        }
      });
    },
    [selectedImageId, updateDocument]
  );

  const handleTextContextMenu = useCallback(
    (event: ReactMouseEvent, sectionId: string, blockId: string) => {
      event.preventDefault();
      selectText(sectionId, blockId);
      setContextMenu({
        kind: "text",
        x: event.clientX,
        y: event.clientY,
      });
    },
    [selectText]
  );

  const handleImageContextMenu = useCallback(
    (event: ReactMouseEvent, sectionId: string, blockId: string) => {
      event.preventDefault();
      selectImage(sectionId, blockId);
      setContextMenu({
        kind: "image",
        x: event.clientX,
        y: event.clientY,
      });
    },
    [selectImage]
  );

  const handleSectionContextMenu = useCallback(
    (event: ReactMouseEvent, sectionId: string) => {
      event.preventDefault();
      selectSection(sectionId);
      setSelectedTextId(null);
      setSelectedImageId(null);
      setSelectedOverlay(null);
      setEditingOverlayId(null);
      setEditingTextId(null);
      setContextMenu({
        kind: "section",
        x: event.clientX,
        y: event.clientY,
      });
    },
    [selectSection]
  );

  const renderInlineToolbar = (options: {
    color: string;
    backgroundColor?: string;
    fontFamily?: string;
    onGrow: () => void;
    onShrink: () => void;
    onFontFamily: (value: string | undefined) => void;
    onColor: (value: string) => void;
    onBackground: (value: string) => void;
    onClearBackground: () => void;
    onTransparentBackground: () => void;
    onSoftBackground: () => void;
    onSolidBackground: () => void;
    onDelete: () => void;
  }) => (
    <div
      className="kexport-mini-toolbar"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button type="button" onClick={options.onGrow}>
        A+
      </button>
      <button type="button" onClick={options.onShrink}>
        A-
      </button>
      <select
        className="kexport-mini-font"
        value={options.fontFamily || ""}
        onChange={(event) => options.onFontFamily(event.target.value || undefined)}
        aria-label="글꼴 선택"
      >
        {NANUM_FONT_OPTIONS.map((font) => (
          <option key={font.label} value={font.value}>
            {font.label}
          </option>
        ))}
      </select>
      <label className="kexport-mini-color">
        <input
          type="color"
          value={options.color}
          onChange={(event) => options.onColor(event.target.value)}
        />
      </label>
      <label className="kexport-mini-color">
        <input
          type="color"
          value={options.backgroundColor || "#ffffff"}
          onChange={(event) => options.onBackground(event.target.value)}
        />
      </label>
      <button type="button" onClick={options.onClearBackground}>
        BG
      </button>
      <button type="button" onClick={options.onTransparentBackground}>
        투명
      </button>
      <button type="button" onClick={options.onSoftBackground}>
        반투명
      </button>
      <button type="button" onClick={options.onSolidBackground}>
        불투명
      </button>
      <button type="button" className="danger" onClick={options.onDelete}>
        삭제
      </button>
    </div>
  );

  const renderTextBlock = (
    section: LayoutSection,
    block: LayoutTextBlock,
    blockIndex: number
  ) => {
    const Tag = blockDisplayTag(block.tag);
    const isSelected = selectedTextId === block.id;
    const isEditing = editingTextId === block.id;
    const isDropBefore =
      dropTarget?.sectionId === section.id && dropTarget.index === blockIndex;

    return (
      <div
        key={block.id}
        className={clsx(
          "kexport-layout-block kexport-layout-text relative",
          `kexport-tag-${block.tag}`,
          isSelected && "is-selected",
          draggedBlock?.blockId === block.id && "is-dragging"
        )}
        style={textBlockWrapperStyle(block)}
        onClick={(event) => {
          event.stopPropagation();
          selectText(section.id, block.id);
        }}
        onContextMenu={(event) => handleTextContextMenu(event, section.id, block.id)}
        onDragOver={(event) => handleBlockDragOver(event, section.id, blockIndex)}
        onDrop={(event) => handleBlockDrop(event, section.id, blockIndex)}
      >
        {editable && isDropBefore && <div className="kexport-drop-indicator top" />}
        {editable && (
          <button
            type="button"
            draggable
            className="kexport-block-drag-handle"
            onClick={(event) => event.stopPropagation()}
            onDragStart={(event) => beginBlockDrag(event, section.id, block.id, block.kind)}
            onDragEnd={handleBlockDragEnd}
            aria-label="텍스트 블록 이동"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}

        {isEditing ? (
          <textarea
            ref={textInputRef}
            value={block.text}
            onChange={(event) => updateTextContent(block.id, event.target.value)}
            onBlur={() => setEditingTextId(null)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setEditingTextId(null);
              }
            }}
            className="kexport-text-editor"
            style={textBlockStyle(block)}
          />
        ) : (
          <Tag
            href={Tag === "a" ? block.href || "#contact" : undefined}
            className={clsx("kexport-text-node", block.className)}
            style={textBlockStyle(block)}
          >
            {block.tag === "li" ? `• ${block.text}` : block.text}
          </Tag>
        )}

        {editable &&
          isSelected &&
          renderInlineToolbar({
            color: block.color || "#111827",
            backgroundColor: block.backgroundColor,
            fontFamily: block.fontFamily || "",
            onGrow: () => adjustSelectedTextFont(2),
            onShrink: () => adjustSelectedTextFont(-2),
            onFontFamily: (value) => applySelectedTextStyle({ fontFamily: value }),
            onColor: (value) => applySelectedTextStyle({ color: value }),
            onBackground: (value) => applySelectedTextStyle({ backgroundColor: value }),
            onClearBackground: () => applySelectedTextStyle({ backgroundColor: undefined }),
            onTransparentBackground: () =>
              applySelectedTextStyle({ backgroundColor: "rgba(255, 255, 255, 0)" }),
            onSoftBackground: () =>
              applySelectedTextStyle({ backgroundColor: "rgba(255, 255, 255, 0.58)" }),
            onSolidBackground: () =>
              applySelectedTextStyle({ backgroundColor: "rgba(255, 255, 255, 0.94)" }),
            onDelete: deleteSelectedText,
          })}

        {editable && (
          <button
            type="button"
            className="kexport-resize-handle"
            onPointerDown={(event) => startResize(event, section.id, block)}
            aria-label="텍스트 블록 크기 조절"
          />
        )}
      </div>
    );
  };

  const renderImageBlock = (
    section: LayoutSection,
    block: LayoutImageBlock,
    blockIndex: number
  ) => {
    const isSelected = selectedImageId === block.id;
    const isAssetRef = isEditorImageAssetRef(block.src);
    const isAssetPending = isAssetRef && !(block.src in resolvedImageSrcs);
    const resolvedSrc = isAssetRef ? resolvedImageSrcs[block.src] || "" : block.src;
    const isBroken =
      brokenImageIds[block.id] ||
      (!isAssetPending &&
        ((isAssetRef && !resolvedSrc) || hasProblemImageSource(block.src)));
    const isDropBefore =
      dropTarget?.sectionId === section.id && dropTarget.index === blockIndex;

    return (
      <figure
        key={block.id}
        className={clsx(
          "kexport-layout-block kexport-layout-image relative",
          isSelected && "is-selected",
          isBroken && "is-broken",
          draggedBlock?.blockId === block.id && "is-dragging"
        )}
        style={imageBlockWrapperStyle(block)}
        onClick={(event) => {
          event.stopPropagation();
          selectImage(section.id, block.id);
        }}
        onContextMenu={(event) => handleImageContextMenu(event, section.id, block.id)}
        onDragOver={(event) => handleBlockDragOver(event, section.id, blockIndex)}
        onDrop={(event) => handleBlockDrop(event, section.id, blockIndex)}
      >
        {editable && isDropBefore && <div className="kexport-drop-indicator top" />}
        {editable && (
          <button
            type="button"
            draggable
            className="kexport-block-drag-handle"
            onClick={(event) => event.stopPropagation()}
            onDragStart={(event) => beginBlockDrag(event, section.id, block.id, block.kind)}
            onDragEnd={handleBlockDragEnd}
            aria-label="이미지 블록 이동"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}
        <div className="kexport-image-stage">
        {isAssetPending ? (
          <div
            className="flex min-h-[180px] items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 text-sm text-gray-400"
            style={imageStyle(block)}
          >
            저장된 이미지 불러오는 중...
          </div>
        ) : (
          <img
            src={resolvedSrc}
            alt={block.alt}
            style={imageStyle(block)}
            onError={() => markImageBroken(block.id)}
          />
        )}
        {(block.overlays || []).map((overlay) => {
          const isOverlaySelected = selectedOverlay?.overlayId === overlay.id;
          const isOverlayEditing = editingOverlayId === overlay.id;
          return (
            <div
              key={overlay.id}
              className={clsx(
                "kexport-image-overlay-layer",
                isOverlaySelected && "is-selected"
              )}
              style={imageOverlayStyle(overlay)}
              onClick={(event) => {
                event.stopPropagation();
                selectOverlay(section.id, block.id, overlay.id);
              }}
            >
              {editable && isOverlaySelected && (
                <>
                  <button
                    type="button"
                    className="kexport-overlay-drag-handle"
                    onPointerDown={(event) =>
                      startOverlayDrag(event, section.id, block.id, overlay)
                    }
                    aria-label="overlay move"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </button>
                  {renderInlineToolbar({
                    color: overlay.color || "#ffffff",
                    backgroundColor: overlay.backgroundColor,
                    fontFamily: overlay.fontFamily || "",
                    onGrow: () =>
                      applySelectedOverlayStyle({
                        fontSize: clamp(getOverlayFontSize(overlay) + 2, 12, 72),
                      }),
                    onShrink: () =>
                      applySelectedOverlayStyle({
                        fontSize: clamp(getOverlayFontSize(overlay) - 2, 12, 72),
                      }),
                    onFontFamily: (value) =>
                      applySelectedOverlayStyle({ fontFamily: value }),
                    onColor: (value) => applySelectedOverlayStyle({ color: value }),
                    onBackground: (value) =>
                      applySelectedOverlayStyle({ backgroundColor: value }),
                    onClearBackground: () =>
                      applySelectedOverlayStyle({ backgroundColor: undefined }),
                    onTransparentBackground: () =>
                      applySelectedOverlayStyle({ backgroundColor: "rgba(255, 255, 255, 0)" }),
                    onSoftBackground: () =>
                      applySelectedOverlayStyle({ backgroundColor: "rgba(255, 255, 255, 0.58)" }),
                    onSolidBackground: () =>
                      applySelectedOverlayStyle({ backgroundColor: "rgba(255, 255, 255, 0.94)" }),
                    onDelete: deleteSelectedOverlay,
                  })}
                </>
              )}
              {isOverlayEditing ? (
                <textarea
                  ref={overlayInputRef}
                  value={overlay.text}
                  onChange={(event) => updateOverlayContent(overlay.id, event.target.value)}
                  onBlur={() => setEditingOverlayId(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setEditingOverlayId(null);
                    }
                  }}
                  className="kexport-text-editor kexport-overlay-editor"
                  style={{
                    ...imageOverlayStyle(overlay),
                    position: "static",
                    left: undefined,
                    top: undefined,
                    width: "100%",
                    minHeight: 84,
                  }}
                />
              ) : (
                <div className="kexport-overlay-text">{overlay.text}</div>
              )}
              {editable && isOverlaySelected && (
                <button
                  type="button"
                  className="kexport-resize-handle"
                  onPointerDown={(event) =>
                    startOverlayResize(event, section.id, block.id, overlay)
                  }
                  aria-label="overlay resize"
                />
              )}
            </div>
          );
        })}
        </div>
        {editable && isSelected && (
          <div className="kexport-image-actions" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={addOverlayToSelectedImage}>
              <Plus className="h-3.5 w-3.5" />
              글씨
            </button>
            <button type="button" onClick={addCoverToSelectedImage}>
              가림
            </button>
            <button type="button" onClick={() => adjustSelectedImageWidth(-10)}>
              작게
            </button>
            <button type="button" onClick={() => adjustSelectedImageWidth(10)}>
              크게
            </button>
            {onRegenerateImage && (
              <button
                type="button"
                className="primary"
                disabled={isBroken || isAssetPending || !resolvedSrc || regeneratingImageId === block.id}
                onClick={() => void regenerateImageBlock(section, block, resolvedSrc)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {regeneratingImageId === block.id ? "생성 중" : "AI"}
              </button>
            )}
            <button type="button" className="danger" onClick={deleteSelectedImage}>
              삭제
            </button>
          </div>
        )}
        {block.caption && <figcaption className="kexport-figcaption">{block.caption}</figcaption>}
        {editable && (
          <button
            type="button"
            className="kexport-resize-handle"
            onPointerDown={(event) => startResize(event, section.id, block)}
            aria-label="이미지 크기 조절"
          />
        )}
      </figure>
    );
  };

  const renderSectionContent = (section: LayoutSection) => {
    const indexedBlocks = section.blocks.map((block, index) => ({ block, index }));
    const textEntries = indexedBlocks.filter(
      (entry): entry is { block: LayoutTextBlock; index: number } => entry.block.kind === "text"
    );
    const imageEntries = indexedBlocks.filter(
      (entry): entry is { block: LayoutImageBlock; index: number } => entry.block.kind === "image"
    );

    if (section.variant === "hero" && textEntries.length > 0 && imageEntries.length > 0) {
      return (
        <div
          className="kexport-hero-stage"
          onDragOver={(event) => handleSectionDragOver(event, section.id, section.blocks.length)}
          onDrop={(event) => handleBlockDrop(event, section.id, section.blocks.length)}
        >
          <div className="kexport-hero-media">
            {imageEntries.map(({ block, index }) => renderImageBlock(section, block, index))}
          </div>
          <div className="kexport-hero-overlay">
            <div className="kexport-hero-panel">
              {textEntries.map(({ block, index }) => renderTextBlock(section, block, index))}
              {editable &&
                dropTarget?.sectionId === section.id &&
                dropTarget.index === section.blocks.length && (
                  <div className="kexport-drop-indicator end" />
                )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className="kexport-section-grid"
        style={getSectionGridStyle(section)}
        onDragOver={(event) => handleSectionDragOver(event, section.id, section.blocks.length)}
        onDrop={(event) => handleBlockDrop(event, section.id, section.blocks.length)}
      >
        {section.blocks.map((block, index) =>
          block.kind === "text"
            ? renderTextBlock(section, block, index)
            : renderImageBlock(section, block, index)
        )}
        {editable &&
          dropTarget?.sectionId === section.id &&
          dropTarget.index === section.blocks.length && (
            <div className="kexport-drop-indicator end" />
          )}
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/[0.06] bg-surface-100/50 px-4 py-2">
        {DEVICES.map((item) => (
          <button
            key={item.id}
            onClick={() => setDevice(item.id)}
            className={clsx(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
              item.id === device
                ? "bg-brand-500/15 text-brand-400"
                : "text-gray-500 hover:bg-white/[0.04] hover:text-gray-300"
            )}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}

        {editable && (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {selectedSection && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/60 px-3 py-2">
                <span className="text-[11px] font-semibold text-gray-300">레이아웃</span>
                <button
                  type="button"
                  onClick={() => updateSectionLayout("stack")}
                  className={clsx(
                    "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold",
                    selectedSection.layout === "stack"
                      ? "bg-brand-500/20 text-brand-200"
                      : "text-gray-400 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  세로
                </button>
                <button
                  type="button"
                  onClick={() => updateSectionLayout("columns")}
                  className={clsx(
                    "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold",
                    selectedSection.layout === "columns"
                      ? "bg-brand-500/20 text-brand-200"
                      : "text-gray-400 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  컬럼
                </button>
                <button
                  type="button"
                  onClick={() => updateSectionLayout("grid")}
                  className={clsx(
                    "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold",
                    selectedSection.layout === "grid"
                      ? "bg-brand-500/20 text-brand-200"
                      : "text-gray-400 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  그리드
                </button>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-gray-400">
                  간격 {normalizeGap(selectedSection)}px
                  <input
                    type="range"
                    min="8"
                    max="48"
                    value={normalizeGap(selectedSection)}
                    onChange={(event) =>
                      updateSectionSettings({ gap: Number(event.target.value) })
                    }
                    className="w-24"
                  />
                </label>
                {selectedSection.layout === "columns" && (
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-gray-400">
                    비율 {normalizeColumnRatios(selectedSection)[0]}:
                    {normalizeColumnRatios(selectedSection)[1]}
                    <input
                      type="range"
                      min="30"
                      max="70"
                      value={normalizeColumnRatios(selectedSection)[0]}
                      onChange={(event) => {
                        const left = Number(event.target.value);
                        updateSectionSettings({ columnRatios: [left, 100 - left] });
                      }}
                      className="w-24"
                    />
                  </label>
                )}
                {selectedSection.layout === "grid" && (
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-gray-400">
                    열 {normalizeGridColumns(selectedSection)}
                    <input
                      type="range"
                      min="2"
                      max="4"
                      step="1"
                      value={normalizeGridColumns(selectedSection)}
                      onChange={(event) =>
                        updateSectionSettings({ gridColumns: Number(event.target.value) })
                      }
                      className="w-20"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => moveSection(-1)}
                  className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-gray-300 hover:bg-white/[0.06]"
                >
                  위로
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(1)}
                  className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-gray-300 hover:bg-white/[0.06]"
                >
                  아래로
                </button>
              </div>
            )}

            {brokenCount > 0 && (
              <button
                type="button"
                onClick={deleteBrokenImages}
                className="flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200 transition-all hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                깨진/저품질 이미지 {brokenCount}개 삭제
              </button>
            )}
          </div>
        )}
      </div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-auto bg-surface-200/30 p-6">
          <div className="mx-auto transition-all duration-500 ease-out" style={{ maxWidth: current.width }}>
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-white shadow-2xl">
              <div className="flex items-center gap-2 border-b bg-gray-100 px-3 py-2">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <div className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
                  <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
                </div>
                <div className="flex-1 rounded-md bg-white px-3 py-0.5 text-[10px] text-gray-400">
                  https://export-preview.local/product
                </div>
              </div>

              <article className="kexport-preview-document">
                {document.sections.map((section) => {
                  const isSectionSelected = section.id === selectedSectionId;
                  return (
                    <section
                      key={section.id}
                      className={clsx(
                        "kexport-layout-section",
                        isSectionSelected && "is-selected"
                      )}
                      style={getSectionStyle(section)}
                      onClick={() => selectSection(section.id)}
                      onContextMenu={(event) => handleSectionContextMenu(event, section.id)}
                    >
                      {editable && (
                        <div className="kexport-section-handle" onClick={(event) => event.stopPropagation()}>
                          <span className="kexport-section-title">
                            <GripHorizontal className="h-3.5 w-3.5" />
                            {section.label}
                          </span>
                          {isSectionSelected && (
                            <span className="kexport-section-actions">
                              <button
                                type="button"
                                onClick={() => addTextBlockToSection(section.id)}
                              >
                                <Plus className="h-3 w-3" />
                                문구
                              </button>
                              <button
                                type="button"
                                onClick={() => addTextBlockToSection(section.id, true)}
                              >
                                배경문구
                              </button>
                              <label>
                                배경
                                <input
                                  type="color"
                                  value={section.backgroundColor || "#f7f7ff"}
                                  onChange={(event) =>
                                    applySectionStyle(section.id, {
                                      backgroundColor: event.target.value,
                                    })
                                  }
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  applySectionStyle(section.id, { backgroundColor: undefined })
                                }
                              >
                                배경삭제
                              </button>
                            </span>
                          )}
                        </div>
                      )}

                      {renderSectionContent(section)}
                    </section>
                  );
                })}
              </article>
            </div>
          </div>
        </div>
      </div>

      {editable && contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed z-[80] min-w-[240px] rounded-xl border border-white/[0.08] bg-[#15161f] p-3 shadow-2xl shadow-black/40"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {contextMenu.kind === "text" && selectedText?.block ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-white">{selectedText.block.label}</p>
                <p className="mt-1 text-[11px] text-gray-400">
                  문구와 색상은 화면에서도, 여기서도 바로 바꿀 수 있습니다.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => adjustSelectedTextFont(2)}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-xs text-gray-200 hover:bg-white/[0.06]"
                >
                  글자 크게
                </button>
                <button
                  type="button"
                  onClick={() => adjustSelectedTextFont(-2)}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-xs text-gray-200 hover:bg-white/[0.06]"
                >
                  글자 작게
                </button>
              </div>
              <label className="flex items-center justify-between gap-3 text-xs text-gray-300">
                글꼴
                <select
                  value={selectedText.block.fontFamily || ""}
                  onChange={(event) =>
                    applySelectedTextStyle({ fontFamily: event.target.value || undefined })
                  }
                  className="min-w-[140px] rounded-lg border border-white/[0.08] bg-[#10111a] px-2 py-1.5 text-xs text-gray-100"
                >
                  {NANUM_FONT_OPTIONS.map((font) => (
                    <option key={font.label} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-gray-300">
                글자색
                <input
                  type="color"
                  value={selectedText.block.color || "#111827"}
                  onChange={(event) =>
                    applySelectedTextStyle({ color: event.target.value })
                  }
                  className="h-8 w-10 rounded border border-white/[0.08] bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-gray-300">
                배경색
                <input
                  type="color"
                  value={selectedText.block.backgroundColor || "#ffffff"}
                  onChange={(event) =>
                    applySelectedTextStyle({ backgroundColor: event.target.value })
                  }
                  className="h-8 w-10 rounded border border-white/[0.08] bg-transparent"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applySelectedTextStyle({ backgroundColor: undefined })}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-xs text-gray-200 hover:bg-white/[0.06]"
                >
                  배경 제거
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedText}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
                >
                  문구 삭제
                </button>
              </div>
            </div>
          ) : contextMenu.kind === "image" && selectedImage?.block ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-white">이미지 메뉴</p>
                <p className="mt-1 text-[11px] text-gray-400">
                  이미지 크기를 바로 바꾸거나 제거합니다.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => adjustSelectedImageWidth(10)}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-xs text-gray-200 hover:bg-white/[0.06]"
                >
                  크게
                </button>
                <button
                  type="button"
                  onClick={() => adjustSelectedImageWidth(-10)}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-xs text-gray-200 hover:bg-white/[0.06]"
                >
                  작게
                </button>
              </div>
              <button
                type="button"
                onClick={deleteSelectedImage}
                className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
              >
                선택 이미지 삭제
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-white">섹션 메뉴</p>
                <p className="mt-1 text-[11px] text-gray-400">
                  섹션 레이아웃을 바꾸거나 섹션 전체를 정리합니다.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => updateSectionLayout("stack")}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-[11px] text-gray-200 hover:bg-white/[0.06]"
                >
                  세로
                </button>
                <button
                  type="button"
                  onClick={() => updateSectionLayout("columns")}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-[11px] text-gray-200 hover:bg-white/[0.06]"
                >
                  컬럼
                </button>
                <button
                  type="button"
                  onClick={() => updateSectionLayout("grid")}
                  className="rounded-lg border border-white/[0.08] px-2 py-1.5 text-[11px] text-gray-200 hover:bg-white/[0.06]"
                >
                  그리드
                </button>
              </div>
              <button
                type="button"
                onClick={deleteSelectedSection}
                className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
              >
                선택 섹션 삭제
              </button>
            </div>
          )}
        </div>
      )}

      <style>{`
        ${NANUM_FONT_IMPORT}
        .kexport-preview-document {
          max-width: 920px;
          margin: 0 auto;
          padding: 40px 32px 56px;
          line-height: 1.65;
          font-size: 16px;
        }
        .kexport-layout-section {
          transition: box-shadow 120ms ease, outline-color 120ms ease;
        }
        .kexport-layout-section.is-selected {
          outline: 2px solid rgba(109, 93, 252, 0.55);
          outline-offset: 6px;
        }
        .kexport-hero-stage {
          position: relative;
          overflow: hidden;
          min-height: 520px;
          border-radius: 24px;
          background: linear-gradient(135deg, #eef2ff 0%, #ffffff 58%, #eef7ff 100%);
          box-shadow: 0 24px 54px rgba(15, 23, 42, 0.1);
        }
        .kexport-hero-media {
          min-height: 520px;
          display: flex;
          align-items: stretch;
          justify-content: center;
        }
        .kexport-hero-media .kexport-layout-image {
          width: 100%;
          max-width: 100%;
          margin: 0;
        }
        .kexport-hero-media .kexport-layout-image img {
          width: 100% !important;
          max-width: 100%;
          min-height: 520px;
          object-fit: cover !important;
          border-radius: 0 !important;
        }
        .kexport-hero-overlay {
          position: absolute;
          left: 28px;
          top: 28px;
          bottom: 28px;
          z-index: 3;
          display: flex;
          align-items: flex-start;
          max-width: min(440px, calc(100% - 56px));
        }
        .kexport-hero-panel {
          display: flex;
          flex-direction: column;
          gap: 12px;
          width: min(440px, 100%);
          padding: 0;
          border-radius: 0;
          background: transparent;
          backdrop-filter: none;
          box-shadow: none;
        }
        .kexport-section-handle {
          position: absolute;
          top: -14px;
          left: 12px;
          z-index: 5;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          max-width: calc(100% - 24px);
          border-radius: 999px;
          background: rgba(17, 24, 39, 0.92);
          padding: 5px 10px;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.18);
        }
        .kexport-section-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }
        .kexport-section-actions {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }
        .kexport-section-actions button,
        .kexport-section-actions label {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border: 0;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          padding: 4px 8px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }
        .kexport-section-actions input[type="color"] {
          width: 18px;
          height: 18px;
          padding: 0;
          overflow: hidden;
          border: 0;
          border-radius: 999px;
          background: transparent;
        }
        .kexport-layout-block {
          position: relative;
        }
        .kexport-hero-panel .kexport-layout-block {
          width: auto !important;
          max-width: 100%;
        }
        .kexport-hero-panel .kexport-layout-text {
          align-self: flex-start;
        }
        .kexport-hero-panel .kexport-tag-h1,
        .kexport-hero-panel .kexport-tag-h2,
        .kexport-hero-panel .kexport-tag-h3 {
          max-width: min(430px, 100%);
        }
        .kexport-hero-panel .kexport-tag-h1 .kexport-text-node,
        .kexport-hero-panel .kexport-tag-h1 .kexport-text-editor,
        .kexport-hero-panel .kexport-tag-h2 .kexport-text-node,
        .kexport-hero-panel .kexport-tag-h2 .kexport-text-editor,
        .kexport-hero-panel .kexport-tag-h3 .kexport-text-node,
        .kexport-hero-panel .kexport-tag-h3 .kexport-text-editor {
          background: transparent !important;
          padding: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          text-shadow: 0 10px 28px rgba(255, 255, 255, 0.42);
        }
        .kexport-hero-panel .kexport-tag-p .kexport-text-node,
        .kexport-hero-panel .kexport-tag-p .kexport-text-editor,
        .kexport-hero-panel .kexport-tag-li .kexport-text-node,
        .kexport-hero-panel .kexport-tag-li .kexport-text-editor {
          background: rgba(255, 255, 255, 0.54) !important;
          border-radius: 16px !important;
          padding: 10px 14px !important;
          backdrop-filter: blur(12px);
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
        }
        .kexport-hero-panel .kexport-tag-a .kexport-text-node,
        .kexport-hero-panel .kexport-tag-a .kexport-text-editor {
          box-shadow: 0 14px 28px rgba(34, 211, 238, 0.2);
        }
        .kexport-hero-panel .eyebrow {
          display: inline-flex !important;
          width: auto !important;
          background: rgba(255, 255, 255, 0.7) !important;
          border-radius: 999px !important;
          padding: 8px 12px !important;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
        }
        .kexport-image-stage {
          position: relative;
          width: 100%;
        }
        .kexport-layout-block.is-selected {
          outline: 2px solid rgba(109, 93, 252, 0.95);
          outline-offset: 4px;
        }
        .kexport-layout-block.is-dragging {
          opacity: 0.42;
        }
        .kexport-block-drag-handle {
          position: absolute;
          left: -10px;
          top: -10px;
          z-index: 6;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border: 0;
          border-radius: 999px;
          background: rgba(17, 24, 39, 0.92);
          color: #ffffff;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.24);
          cursor: grab;
          opacity: 0;
          transition: opacity 120ms ease, transform 120ms ease;
        }
        .kexport-block-drag-handle:active {
          cursor: grabbing;
        }
        .kexport-layout-block:hover .kexport-block-drag-handle,
        .kexport-layout-block.is-selected .kexport-block-drag-handle {
          opacity: 1;
        }
        .kexport-drop-indicator {
          position: absolute;
          left: -8px;
          right: -8px;
          height: 0;
          border-top: 3px solid rgba(109, 93, 252, 0.95);
          box-shadow: 0 0 0 1px rgba(109, 93, 252, 0.12);
          pointer-events: none;
        }
        .kexport-drop-indicator.top {
          top: -10px;
        }
        .kexport-drop-indicator.end {
          position: relative;
          left: 0;
          right: 0;
          width: 100%;
          margin-top: -6px;
          margin-bottom: 2px;
        }
        .kexport-text-node {
          box-sizing: border-box;
          white-space: pre-wrap;
          border: 0;
          resize: none;
        }
        .kexport-text-editor {
          width: 100%;
          box-sizing: border-box;
          border: 2px solid rgba(109, 93, 252, 0.85);
          outline: none;
          resize: vertical;
        }
        .kexport-overlay-editor {
          min-height: 84px;
          resize: both;
        }
        .kexport-image-overlay-layer {
          z-index: 4;
        }
        .kexport-image-overlay-layer.is-selected {
          outline: 2px solid rgba(255, 255, 255, 0.9);
          outline-offset: 4px;
        }
        .kexport-overlay-text {
          min-height: 42px;
        }
        .kexport-overlay-drag-handle {
          position: absolute;
          left: -12px;
          top: -12px;
          z-index: 7;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border: 0;
          border-radius: 999px;
          background: rgba(17, 24, 39, 0.92);
          color: #ffffff;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.24);
          cursor: grab;
        }
        .kexport-overlay-drag-handle:active {
          cursor: grabbing;
        }
        .kexport-mini-toolbar {
          position: absolute;
          top: -42px;
          right: 0;
          z-index: 7;
          display: inline-flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          max-width: min(460px, calc(100vw - 80px));
          padding: 6px;
          border-radius: 12px;
          background: rgba(15, 23, 42, 0.94);
          box-shadow: 0 16px 32px rgba(15, 23, 42, 0.28);
          backdrop-filter: blur(10px);
        }
        .kexport-mini-toolbar button {
          border: 0;
          border-radius: 8px;
          padding: 6px 8px;
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
        }
        .kexport-mini-toolbar button.danger {
          background: rgba(239, 68, 68, 0.16);
          color: #fecaca;
        }
        .kexport-mini-font {
          max-width: 126px;
          height: 28px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
          padding: 0 8px;
          font-size: 11px;
          font-weight: 700;
          outline: none;
        }
        .kexport-mini-font option {
          color: #111827;
          background: #ffffff;
        }
        .kexport-mini-color {
          width: 28px;
          height: 28px;
          overflow: hidden;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .kexport-mini-color input {
          width: 34px;
          height: 34px;
          margin: -3px;
          border: 0;
          background: transparent;
          padding: 0;
        }
        .kexport-figcaption {
          margin-top: 8px;
          color: #64748b;
          font-size: 13px;
        }
        .kexport-add-overlay {
          display: none;
        }
        .kexport-ai-regenerate {
          display: none;
        }
        .kexport-image-actions {
          position: absolute;
          right: 16px;
          top: 16px;
          z-index: 6;
          display: inline-flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          max-width: min(520px, calc(100% - 32px));
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.88);
          padding: 6px;
          box-shadow: 0 16px 32px rgba(15, 23, 42, 0.26);
          backdrop-filter: blur(10px);
        }
        .kexport-image-actions button {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.09);
          color: #ffffff;
          padding: 7px 10px;
          font-size: 11px;
          font-weight: 700;
        }
        .kexport-image-actions button.primary {
          background: linear-gradient(135deg, #7c3aed, #2563eb);
        }
        .kexport-image-actions button.danger {
          background: rgba(239, 68, 68, 0.18);
          color: #fecaca;
        }
        .kexport-image-actions button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }
        .kexport-layout-image.is-broken img {
          min-height: 120px;
          border: 2px dashed #ef4444;
          background:
            linear-gradient(135deg, rgba(239, 68, 68, 0.16), rgba(239, 68, 68, 0.04)),
            repeating-linear-gradient(45deg, #f8fafc 0 12px, #e5e7eb 12px 24px);
          object-fit: contain;
          opacity: 0.72;
        }
        .kexport-resize-handle {
          position: absolute;
          right: -8px;
          bottom: -8px;
          z-index: 5;
          height: 16px;
          width: 16px;
          border: 0;
          border-radius: 4px;
          background: #6d5dfc;
          box-shadow: 0 8px 20px rgba(83, 70, 232, 0.28);
          cursor: nwse-resize;
          opacity: 0;
          transition: opacity 120ms ease;
        }
        .kexport-layout-block:hover .kexport-resize-handle,
        .kexport-layout-block.is-selected .kexport-resize-handle {
          opacity: 1;
        }
        @media (max-width: 820px) {
          .kexport-hero-stage {
            min-height: auto;
          }
          .kexport-hero-media .kexport-layout-image img {
            min-height: 360px;
          }
          .kexport-hero-overlay {
            position: static;
            max-width: none;
            padding: 18px;
          }
          .kexport-hero-panel {
            margin-top: -18px;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
