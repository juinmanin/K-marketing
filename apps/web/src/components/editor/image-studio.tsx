"use client";

import {
  ChangeEvent,
  DragEvent as ReactDragEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent,
  WheelEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Crop,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Lock,
  Move,
  Pipette,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
  Unlock,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import {
  getEditorImageAssetObjectUrl,
  isEditorImageAssetRef,
} from "@/lib/editor-image-assets";
import {
  getLocalizedContext,
  getProjectInput,
} from "@/lib/project-workspace";
import { getKexportSettings } from "@/lib/settings";

type CropBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type BaseImage = {
  src: string;
  width: number;
  height: number;
};

type ImageLayer = {
  id: string;
  kind: "text" | "image" | "shape";
  name: string;
  x: number;
  y: number;
  size: number;
  width?: number;
  height?: number;
  opacity?: number;
  text?: string;
  color?: string;
  src?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  crop?: CropBox;
  hidden?: boolean;
  locked?: boolean;
};

type DragState = {
  id: string;
  offsetX: number;
  offsetY: number;
};

type CropTarget =
  | {
      type: "base";
    }
  | {
      type: "layer";
      id: string;
    };

type CropDragState = {
  target: CropTarget;
  startX: number;
  startY: number;
  startCrop: CropBox;
  displayWidth: number;
  displayHeight: number;
};

type EditorSnapshot = {
  baseImage: BaseImage | null;
  baseScale: number;
  baseCrop: CropBox;
  layers: ImageLayer[];
};

type AiImagePresetId =
  | "hero-banner"
  | "cleansing-method"
  | "usage-method"
  | "skin-change"
  | "benefit-proof"
  | "cta-banner";

type AiImageWorkflow = "reference" | "new";

type GeneratedImageResult = {
  id: string;
  src: string;
  blob: Blob;
  prompt: string;
  preset: AiImagePresetId;
  label: string;
  workflow: AiImageWorkflow;
  model: string;
  size: string;
};

interface ImageStudioProps {
  open: boolean;
  projectId: string;
  initialImageSrc?: string;
  onClose: () => void;
  onSave: (result: {
    blob: Blob;
    previewUrl: string;
    destination?: "draft" | "localized";
  }) => Promise<void> | void;
}

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 675;
const FULL_CROP: CropBox = { x: 0, y: 0, width: 1, height: 1 };
const MIN_CROP_SIZE = 0.08;
const MAX_HISTORY = 40;
const TEXT_LAYER_FRAME = 8;
const IMAGE_FILE_ACCEPT =
  "image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.jfif,.pjpeg,.pjp";
const AI_IMAGE_PRESETS: Array<{
  id: AiImagePresetId;
  label: string;
  description: string;
}> = [
  {
    id: "hero-banner",
    label: "광고 배너",
    description: "대표 제품 컷과 핵심 메시지가 먼저 보이는 메인 배너",
  },
  {
    id: "cleansing-method",
    label: "세정 설명",
    description: "세정 포인트, 효소 클렌징, 질감 변화를 설명하는 비주얼",
  },
  {
    id: "usage-method",
    label: "사용 방법",
    description: "단계별 사용 방법과 루틴 안내에 맞는 모바일 배너",
  },
  {
    id: "skin-change",
    label: "피부 변화",
    description: "사용 전후 느낌, 맑아진 인상, 루틴 변화를 보여주는 컷",
  },
  {
    id: "benefit-proof",
    label: "효능 강조",
    description: "핵심 성분, 기능적 가치, 사용감 포인트를 강조하는 배너",
  },
  {
    id: "cta-banner",
    label: "CTA 배너",
    description: "마무리 구매 유도와 문의 전환에 맞는 하단 배너",
  },
];

const AI_IMAGE_WORKFLOWS: Array<{
  id: AiImageWorkflow;
  label: string;
  description: string;
}> = [
  {
    id: "reference",
    label: "제품 이미지 기반 변형",
    description: "기존 제품 사진의 패키지와 형태를 유지하면서 광고컷으로 재구성",
  },
  {
    id: "new",
    label: "새 광고 이미지 생성",
    description: "제품 정보를 바탕으로 상세페이지에 넣을 새 배너/광고컷 생성",
  },
];

const SHAPE_LAYER_PRESETS = [
  { id: "soft-cover", label: "반투명", color: "#fffaf3", opacity: 72 },
  { id: "solid-cover", label: "완전 불투명", color: "#ffffff", opacity: 100 },
  { id: "text-eraser", label: "텍스트 지우개", color: "#fffdf8", opacity: 100 },
] as const;

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function base64ToBlob(base64: string, mimeType = "image/png") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const createImage = (withCors: boolean) => {
      const image = new Image();
      if (withCors && !src.startsWith("data:")) {
        image.crossOrigin = "anonymous";
      }
      image.onload = () => resolve(image);
      image.onerror = () => {
        if (withCors && !src.startsWith("data:")) {
          createImage(false);
          return;
        }
        reject(new Error("Image could not be loaded"));
      };
      image.src = src;
    };

    createImage(true);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png") {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type);
  });
}

function normalizeRenderableImageSrc(src: string) {
  if (
    !src ||
    src.startsWith("data:") ||
    src.startsWith("blob:") ||
    src.startsWith("/api/image-proxy?")
  ) {
    return src;
  }

  if (/^https?:\/\//i.test(src)) {
    return `/api/image-proxy?src=${encodeURIComponent(src)}`;
  }

  return src;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function copyCrop(crop?: CropBox): CropBox {
  return crop ? { ...crop } : { ...FULL_CROP };
}

function clampCrop(crop: CropBox): CropBox {
  const width = clamp(crop.width, MIN_CROP_SIZE, 1);
  const height = clamp(crop.height, MIN_CROP_SIZE, 1);

  return {
    width,
    height,
    x: clamp(crop.x, 0, 1 - width),
    y: clamp(crop.y, 0, 1 - height),
  };
}

function zoomCrop(crop: CropBox, factor: number, anchorX = 0.5, anchorY = 0.5) {
  const current = copyCrop(crop);
  const nextWidth = clamp(current.width / factor, MIN_CROP_SIZE, 1);
  const nextHeight = clamp(current.height / factor, MIN_CROP_SIZE, 1);
  const sourceX = current.x + current.width * anchorX;
  const sourceY = current.y + current.height * anchorY;

  return clampCrop({
    x: sourceX - nextWidth * anchorX,
    y: sourceY - nextHeight * anchorY,
    width: nextWidth,
    height: nextHeight,
  });
}

function panCrop(
  crop: CropBox,
  deltaX: number,
  deltaY: number,
  displayWidth: number,
  displayHeight: number
) {
  const current = copyCrop(crop);

  return clampCrop({
    ...current,
    x: current.x - (deltaX / Math.max(displayWidth, 1)) * current.width,
    y: current.y - (deltaY / Math.max(displayHeight, 1)) * current.height,
  });
}

function getBaseRect(
  baseImage: BaseImage | null,
  baseScale: number,
  baseCrop: CropBox = FULL_CROP
) {
  if (!baseImage) return null;

  const crop = clampCrop(baseCrop);
  const sourceWidth = baseImage.width * crop.width;
  const sourceHeight = baseImage.height * crop.height;
  const fitScale =
    Math.min(CANVAS_WIDTH / sourceWidth, CANVAS_HEIGHT / sourceHeight) *
    (baseScale / 100);
  const width = sourceWidth * fitScale;
  const height = sourceHeight * fitScale;

  return {
    x: (CANVAS_WIDTH - width) / 2,
    y: (CANVAS_HEIGHT - height) / 2,
    width,
    height,
  };
}

function getTextLines(layer: ImageLayer) {
  return (layer.text || "").split(/\r?\n/);
}

let textMeasureCanvas: HTMLCanvasElement | null = null;

function measureTextWidth(text: string, fontSize: number) {
  if (typeof document === "undefined") {
    return text.length * fontSize * 0.58;
  }

  textMeasureCanvas ||= document.createElement("canvas");
  const context = textMeasureCanvas.getContext("2d");
  if (!context) return text.length * fontSize * 0.58;

  context.font = `700 ${fontSize}px Arial, sans-serif`;
  return context.measureText(text).width;
}

function getAutoTextLayerWidth(layer: ImageLayer) {
  const longestLine = getTextLines(layer).reduce((max, line) => {
    return Math.max(max, measureTextWidth(line, layer.size));
  }, 0);

  return clamp(Math.max(140, longestLine + layer.size * 0.8), 140, 980);
}

function getTextLayerWidth(layer: ImageLayer) {
  return clamp(layer.width ?? getAutoTextLayerWidth(layer), 80, 980);
}

function wrapTextLine(line: string, maxWidth: number, fontSize: number) {
  if (!line) return [""];
  if (measureTextWidth(line, fontSize) <= maxWidth) return [line];

  const wrapped: string[] = [];
  let current = "";

  for (const char of Array.from(line)) {
    const next = `${current}${char}`;
    if (current && measureTextWidth(next, fontSize) > maxWidth) {
      wrapped.push(current.trimEnd());
      current = char.trim() ? char : "";
    } else {
      current = next;
    }
  }

  if (current || wrapped.length === 0) {
    wrapped.push(current.trimEnd());
  }

  return wrapped;
}

function getWrappedTextLines(layer: ImageLayer) {
  const width = getTextLayerWidth(layer);
  return getTextLines(layer).flatMap((line) =>
    wrapTextLine(line, width, layer.size)
  );
}

function getTextLayerHeight(layer: ImageLayer) {
  return Math.max(layer.size, getWrappedTextLines(layer).length * layer.size * 1.18);
}

function getImageLayerHeight(layer: ImageLayer) {
  if (!layer.naturalWidth || !layer.naturalHeight) return layer.size;

  const crop = clampCrop(copyCrop(layer.crop));
  const sourceWidth = layer.naturalWidth * crop.width;
  const sourceHeight = layer.naturalHeight * crop.height;

  return layer.size * (sourceHeight / Math.max(sourceWidth, 1));
}

function getLayerHeight(layer: ImageLayer) {
  if (layer.kind === "image") return getImageLayerHeight(layer);
  if (layer.kind === "shape") return layer.height || 80;
  return getTextLayerHeight(layer);
}

function getLayerWidth(layer: ImageLayer) {
  if (layer.kind === "text") return getTextLayerWidth(layer);
  return layer.size;
}

function getWorkspaceBounds(
  baseRect: ReturnType<typeof getBaseRect>,
  layers: ImageLayer[]
) {
  const padding = 120;
  const rects = [
    { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    ...(baseRect ? [baseRect] : []),
    ...layers.map((layer) => ({
      x: layer.x,
      y: layer.y,
      width: getLayerWidth(layer),
      height: getLayerHeight(layer),
    })),
  ];

  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));

  return {
    width: right - left + padding * 2,
    height: bottom - top + padding * 2,
    offsetX: padding - left,
    offsetY: padding - top,
  };
}

function isPointInRect(
  point: { x: number; y: number },
  rect: { x: number; y: number; width: number; height: number }
) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function rgbToHex(red: number, green: number, blue: number) {
  return `#${[red, green, blue]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

function cloneLayer(layer: ImageLayer): ImageLayer {
  return {
    ...layer,
    crop: layer.crop ? { ...layer.crop } : undefined,
    hidden: layer.hidden ?? false,
    locked: layer.locked ?? false,
  };
}

function cloneSnapshot(snapshot: EditorSnapshot): EditorSnapshot {
  return {
    baseImage: snapshot.baseImage ? { ...snapshot.baseImage } : null,
    baseScale: snapshot.baseScale,
    baseCrop: { ...snapshot.baseCrop },
    layers: snapshot.layers.map(cloneLayer),
  };
}

function CroppedImage({
  src,
  alt,
  crop,
  width,
  height,
}: {
  src: string;
  alt: string;
  crop: CropBox;
  width: number;
  height: number;
}) {
  const normalizedCrop = clampCrop(crop);
  const fullWidth = width / normalizedCrop.width;
  const fullHeight = height / normalizedCrop.height;

  return (
    <span className="relative block h-full w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          left: -normalizedCrop.x * fullWidth,
          top: -normalizedCrop.y * fullHeight,
          width: fullWidth,
          height: fullHeight,
        }}
      />
    </span>
  );
}

function buildLocalizedOverlayLayers(baseRect: {
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  const settings = getKexportSettings();
  const context = getLocalizedContext(settings);
  const id = () => crypto.randomUUID();
  const topY = baseRect.y + Math.max(18, baseRect.height * 0.06);
  const leftX = baseRect.x + Math.max(18, baseRect.width * 0.08);
  const textWidth = Math.max(260, baseRect.width * 0.82);

  if (context.locale === "ja-JP") {
    return [
      {
        id: id(),
        kind: "shape" as const,
        name: "Localized cover",
        x: leftX - 12,
        y: topY - 10,
        size: textWidth,
        height: 128,
        color: "#fffaf3",
        opacity: 94,
      },
      {
        id: id(),
        kind: "text" as const,
        name: "Japanese headline",
        text: "\u6bce\u65e5\u306e\u30b1\u30a2\u306b\n\u97d3\u56fd\u767a\u306e\u4e0a\u8cea\u611f\u3092",
        color: "#172033",
        x: leftX,
        y: topY,
        size: 34,
        width: Math.max(180, baseRect.width * 0.34),
      },
      {
        id: id(),
        kind: "shape" as const,
        name: "Localized CTA cover",
        x: leftX - 12,
        y: baseRect.y + baseRect.height - 104,
        size: Math.max(240, baseRect.width * 0.58),
        height: 72,
        color: context.brandColor,
        opacity: 94,
      },
      {
        id: id(),
        kind: "text" as const,
        name: "Japanese CTA",
        text: "\u8a73\u3057\u304f\u76f8\u8ac7\u3059\u308b",
        color: "#ffffff",
        x: leftX + 8,
        y: baseRect.y + baseRect.height - 88,
        size: 26,
        width: Math.max(150, baseRect.width * 0.26),
      },
    ];
  }

  if (context.locale === "ms-MY") {
    return [
      {
        id: id(),
        kind: "shape" as const,
        name: "Localized cover",
        x: leftX - 12,
        y: topY - 10,
        size: textWidth,
        height: 112,
        color: "#fffaf3",
        opacity: 94,
      },
      {
        id: id(),
        kind: "text" as const,
        name: "Malay headline",
        text: "Penjagaan harian\nberkualiti dari Korea",
        color: "#172033",
        x: leftX,
        y: topY,
        size: 32,
        width: Math.max(240, baseRect.width * 0.46),
      },
    ];
  }

  return [];
}

function getAiPresetLabel(preset: AiImagePresetId) {
  return AI_IMAGE_PRESETS.find((option) => option.id === preset)?.label || "광고 배너";
}

function buildAiImagePrompt(
  projectId: string,
  preset: AiImagePresetId,
  userPrompt: string,
  hasReferenceImage: boolean,
  output: {
    workflow: AiImageWorkflow;
    size: string;
    quality: string;
  }
) {
  const settings = getKexportSettings();
  const context = getLocalizedContext(settings);
  const input = getProjectInput(projectId, settings);
  const brief = input.brief;
  const productName = brief.productName || context.brandName || "Korean export product";
  const category = brief.productCategory || context.subcategory || context.category;
  const targetCustomer = brief.targetCustomer || "buyers and end customers";
  const keySpecs = brief.keySpecs
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
  const usp = brief.usp
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);

  const presetDirectives: Record<AiImagePresetId, string[]> = {
    "hero-banner": [
      "Create a premium mobile-first hero banner with the product clearly dominant.",
      "Reserve clean negative space for a short headline and CTA.",
      "Show a polished commercial lighting setup suitable for an export detail page.",
    ],
    "cleansing-method": [
      "Visualize the cleansing method in a simple step-led composition.",
      "Show texture, foam, water, or product action in a clean instructional way.",
      "Make the scene easy for buyers and consumers to understand at a glance.",
    ],
    "usage-method": [
      "Create a step-by-step usage visual optimized for mobile detail pages.",
      "Emphasize clarity, hand interaction, and easy routine understanding.",
      "Keep the composition clean enough for short localized guidance copy.",
    ],
    "skin-change": [
      "Communicate fresher-looking skin condition and routine improvement without unrealistic claims.",
      "Use soft premium beauty lighting and commercial-grade composition.",
      "Avoid medical before-after framing and keep the result believable.",
    ],
    "benefit-proof": [
      "Focus on the product's key functional benefits with ingredient or texture cues.",
      "Make the product feel trustworthy, premium, and export-ready.",
      "Balance commercial beauty appeal with clear proof-oriented storytelling.",
    ],
    "cta-banner": [
      "Create a clean closing banner designed to support inquiry or purchase action.",
      "Leave room for a short CTA and a support line.",
      "Keep the composition premium, simple, and conversion-focused.",
    ],
  };

  const languageInstruction =
    context.locale === "ja-JP"
      ? "If any text is rendered inside the image, use only natural Japanese and keep it very short."
      : context.locale === "ms-MY"
        ? "If any text is rendered inside the image, use only natural Bahasa Melayu and keep it very short."
        : "If any text is rendered inside the image, use only the selected market language and keep it very short.";

  return [
    "[ROLE]",
    "You are an export-detail-page art director and commercial image prompt engineer.",
    "",
    "[PRODUCT BRIEF]",
    `Product: ${productName}.`,
    `Category: ${category}.`,
    `Target market: ${context.market}.`,
    `Target language: ${context.language}.`,
    `Target customer: ${targetCustomer}.`,
    keySpecs.length > 0 ? `Key specs to reflect visually: ${keySpecs.join("; ")}.` : "",
    usp.length > 0 ? `Core differentiators to reinforce: ${usp.join("; ")}.` : "",
    "",
    "[IMAGE TASK]",
    `Preset: ${getAiPresetLabel(preset)}.`,
    `Workflow: ${
      output.workflow === "reference"
        ? "reference-image transformation"
        : "new advertising image generation"
    }.`,
    `Output size: ${output.size}. Quality target: ${output.quality}.`,
    hasReferenceImage
      ? "Use the provided product image as the product reference. Keep the product silhouette, package identity, color cues, and brand feel recognizable while redesigning the scene."
      : "Create a brand-safe new advertising visual that feels consistent with a Korean export product detail page.",
    ...presetDirectives[preset],
    "",
    "[LAYOUT AND TEXT RULES]",
    "Design for a mobile commerce detail page banner with strong product visibility.",
    "Use product-first composition, clean negative space, premium commercial lighting, and an editable-safe area for short copy.",
    languageInstruction,
    "If text appears inside the image, use only 1 short headline and 1 short CTA. Do not include random text, Korean text, competitor brands, QR codes, unreadable small text, or fake certification marks.",
    "Avoid misleading claims, medical before-after claims, exaggerated efficacy, or regulatory-risk promises.",
    "",
    "[COMPANY STYLE GUIDE]",
    settings.ai.imagePromptGuide
      ? settings.ai.imagePromptGuide
      : "Premium export-ready ecommerce image, refined lighting, clean background, localized but not cluttered.",
    "",
    userPrompt.trim() ? "[USER EXTRA DIRECTION]" : "",
    userPrompt.trim(),
  ]
    .filter(Boolean)
    .join("\n");
}

export function ImageStudio({
  open,
  projectId,
  initialImageSrc,
  onClose,
  onSave,
}: ImageStudioProps) {
  const baseInputRef = useRef<HTMLInputElement>(null);
  const layerInputRef = useRef<HTMLInputElement>(null);
  const textEditorRef = useRef<HTMLTextAreaElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const stageSurfaceRef = useRef<HTMLDivElement>(null);
  const wheelHistoryAtRef = useRef(0);
  const [stageScale, setStageScale] = useState(1);
  const [baseImage, setBaseImage] = useState<BaseImage | null>(null);
  const [baseScale, setBaseScale] = useState(72);
  const [baseCrop, setBaseCrop] = useState<CropBox>({ ...FULL_CROP });
  const [exportScale, setExportScale] = useState(3);
  const [layers, setLayers] = useState<ImageLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [cropDragState, setCropDragState] = useState<CropDragState | null>(null);
  const [eyedropperActive, setEyedropperActive] = useState(false);
  const [pickedColor, setPickedColor] = useState("#ffffff");
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [aiPreset, setAiPreset] = useState<AiImagePresetId>("hero-banner");
  const [aiWorkflow, setAiWorkflow] = useState<AiImageWorkflow>("reference");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiSize, setAiSize] = useState("1024x1536");
  const [aiQuality, setAiQuality] = useState(() => getKexportSettings().ai.imageQuality);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageResult[]>([]);
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);

  const selectedLayer = useMemo(
    () => layers.find((layer) => layer.id === selectedLayerId) || null,
    [layers, selectedLayerId]
  );
  const selectedLayerIndex = useMemo(
    () => layers.findIndex((layer) => layer.id === selectedLayerId),
    [layers, selectedLayerId]
  );
  const baseRect = getBaseRect(baseImage, baseScale, baseCrop);
  const workspaceBounds = useMemo(
    () => getWorkspaceBounds(baseRect, layers.filter((layer) => !layer.hidden)),
    [baseRect, layers]
  );
  const cropModeActive = cropTarget !== null;

  useEffect(() => {
    if (!open || selectedLayer?.kind !== "text" || !textEditorRef.current) return;

    const frame = requestAnimationFrame(() => {
      const editor = textEditorRef.current;
      if (!editor) return;
      editor.focus();
      const length = editor.value.length;
      editor.setSelectionRange(length, length);
    });

    return () => cancelAnimationFrame(frame);
  }, [open, selectedLayer?.id, selectedLayer?.kind]);

  useEffect(() => {
    if (!open || !stageFrameRef.current) return;

    const frame = stageFrameRef.current;
    const observer = new ResizeObserver(([entry]) => {
      setStageScale(entry.contentRect.width / CANVAS_WIDTH);
    });
    observer.observe(frame);

    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    setBaseImage(null);
    setBaseScale(72);
    setBaseCrop({ ...FULL_CROP });
    setLayers([]);
    setSelectedLayerId(null);
    setDragState(null);
    setCropTarget(null);
    setCropDragState(null);
    setEyedropperActive(false);
    setActionError("");
    setHistory([]);
    setGeneratedImages([]);
  }, [open]);

  useEffect(() => {
    if (!baseImage) {
      setAiWorkflow("new");
      return;
    }

    setAiWorkflow("reference");
  }, [baseImage?.src]);

  const captureSnapshot = (): EditorSnapshot => ({
    baseImage: baseImage ? { ...baseImage } : null,
    baseScale,
    baseCrop: { ...baseCrop },
    layers: layers.map(cloneLayer),
  });

  const pushHistory = () => {
    const snapshot = captureSnapshot();
    setHistory((current) => [...current.slice(-(MAX_HISTORY - 1)), snapshot]);
  };

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;

    const snapshot = cloneSnapshot(previous);
    setBaseImage(snapshot.baseImage);
    setBaseScale(snapshot.baseScale);
    setBaseCrop(snapshot.baseCrop);
    setLayers(snapshot.layers);
    setHistory((current) => current.slice(0, -1));
    setDragState(null);
    setCropDragState(null);
    setCropTarget(null);
  };

  const getStagePoint = (event: PointerEvent | WheelEvent) => {
    const rect = stageSurfaceRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };

    return {
      x: clamp((event.clientX - rect.left) / stageScale, 0, CANVAS_WIDTH),
      y: clamp((event.clientY - rect.top) / stageScale, 0, CANVAS_HEIGHT),
    };
  };

  const updateLayer = (patch: Partial<ImageLayer>, withUndo = true) => {
    if (!selectedLayerId) return;
    if (withUndo) pushHistory();
    setLayers((current) =>
      current.map((layer) =>
        layer.id === selectedLayerId ? { ...layer, ...patch } : layer
      )
    );
  };

  const updateLayerById = (
    id: string,
    patch: Partial<ImageLayer>,
    withUndo = false
  ) => {
    if (withUndo) pushHistory();
    setLayers((current) =>
      current.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer))
    );
  };

  const applyPickedColor = (color: string) => {
    setPickedColor(color);
    if (
      !selectedLayer?.locked &&
      (selectedLayer?.kind === "text" || selectedLayer?.kind === "shape")
    ) {
      updateLayer({ color }, true);
    }
  };

  const applyBaseImageSource = async (src: string) => {
    const image = await loadImage(src);
    const nextBaseImage = { src, width: image.width, height: image.height };
    const nextBaseScale = 100;
    const nextBaseRect = getBaseRect(nextBaseImage, nextBaseScale, FULL_CROP);
    const overlayLayers = nextBaseRect ? buildLocalizedOverlayLayers(nextBaseRect) : [];
    setBaseImage(nextBaseImage);
    setActionError("");
    setBaseCrop({ ...FULL_CROP });
    setBaseScale(nextBaseScale);
    setLayers(overlayLayers);
    setSelectedLayerId(overlayLayers[1]?.id || overlayLayers[0]?.id || null);
    setCropTarget(null);
    setExportScale(
      clamp(
        Math.ceil(
          Math.max(image.width / CANVAS_WIDTH, image.height / CANVAS_HEIGHT, 3)
        ),
        2,
        4
      )
    );
  };

  const resolveLocalImageSource = async (file: File) => {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await loadImage(dataUrl);
      return dataUrl;
    } catch {
      const objectUrl = URL.createObjectURL(file);
      try {
        await loadImage(objectUrl);
        return objectUrl;
      } catch {
        URL.revokeObjectURL(objectUrl);
        throw new Error("Selected file could not be rendered");
      }
    }
  };

  const resolveInitialImageSource = async () => {
    if (!initialImageSrc) return "";
    const resolvedSource = isEditorImageAssetRef(initialImageSrc)
      ? await getEditorImageAssetObjectUrl(initialImageSrc)
      : initialImageSrc;
    return resolvedSource ? normalizeRenderableImageSrc(resolvedSource) : "";
  };

  const loadBaseFile = async (file: File) => {
    pushHistory();
    const src = await resolveLocalImageSource(file);
    await applyBaseImageSource(src);
  };

  const loadLayerFile = async (file: File) => {
    pushHistory();
    const src = await resolveLocalImageSource(file);
    const image = await loadImage(src);
    const layer: ImageLayer = {
      id: crypto.randomUUID(),
      kind: "image",
      name: file.name,
      src,
      naturalWidth: image.width,
      naturalHeight: image.height,
      crop: { ...FULL_CROP },
      x: 760,
      y: 80,
      size: 240,
    };
    setLayers((current) => [...current, layer]);
    setSelectedLayerId(layer.id);
    setCropTarget(null);
    setActionError("");
  };

  const loadCurrentEditorImage = async () => {
    try {
      if (!initialImageSrc) return;
      pushHistory();
      const src = await resolveInitialImageSource();
      if (!src) {
        setActionError("현재 편집기 이미지를 가져오지 못했습니다.");
        return;
      }
      await applyBaseImageSource(src);
    } catch {
      setActionError("현재 편집기 이미지를 불러오지 못했습니다.");
    }
  };

  const handleBaseImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await loadBaseFile(file);
    } catch {
      setActionError(
        "선택한 이미지를 불러오지 못했습니다. PNG, JPG, WEBP, GIF, AVIF, JFIF 파일을 다시 시도해 주세요."
      );
    } finally {
      event.target.value = "";
    }
  };

  const handleLayerImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await loadLayerFile(file);
    } catch {
      setActionError(
        "추가 이미지를 불러오지 못했습니다. PNG, JPG, WEBP, GIF, AVIF, JFIF 파일을 다시 시도해 주세요."
      );
    } finally {
      event.target.value = "";
    }
  };

  const handleStageFileDrop = async (event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = Array.from(event.dataTransfer.files).find((item) =>
      item.type.startsWith("image/")
    );
    if (!file) return;

    try {
      await loadBaseFile(file);
    } catch {
      setActionError(
        "드래그한 이미지를 불러오지 못했습니다. PNG, JPG, WEBP, GIF, AVIF, JFIF 파일을 다시 시도해 주세요."
      );
    }
  };

  const addTextLayer = () => {
    pushHistory();
    const settings = getKexportSettings();
    const context = getLocalizedContext(settings);
    const layer: ImageLayer = {
      id: crypto.randomUUID(),
      kind: "text",
      name: "Localized text",
      text:
        context.locale === "ja-JP"
          ? "日本向けコピー"
          : context.locale === "ms-MY"
            ? "Salinan utama"
            : "Primary copy",
      color: pickedColor,
      x: 96,
      y: 540,
      size: 44,
      width: 320,
    };
    setLayers((current) => [...current, layer]);
    setSelectedLayerId(layer.id);
    setCropTarget(null);
  };

  const generateAiImage = async () => {
    setGeneratingImage(true);
    setActionError("");

    try {
      const prompt = buildAiImagePrompt(
        projectId,
        aiPreset,
        aiPrompt,
        Boolean(baseImage && aiWorkflow === "reference"),
        {
          workflow: aiWorkflow,
          size: aiSize,
          quality: aiQuality,
        }
      );
      const settings = getKexportSettings();

      const payload = new FormData();
      payload.append("model", settings.ai.imageModel);
      payload.append("prompt", prompt);
      payload.append("size", aiSize);
      payload.append("quality", aiQuality);
      payload.append("background", "opaque");
      payload.append("outputFormat", "png");
      payload.append("workflow", aiWorkflow);

      if (baseImage && aiWorkflow === "reference") {
        const sourceResponse = await fetch(baseImage.src);
        const sourceBlob = await sourceResponse.blob();
        payload.append("sourceImage", sourceBlob, "reference-image.png");
      }

      const response = await fetch("/api/ai-images", {
        method: "POST",
        body: payload,
      });

      const result = await response.json();
      if (!response.ok || !result?.imageBase64) {
        throw new Error(result?.message || "AI image generation failed.");
      }

      const mimeType =
        typeof result.mimeType === "string" && result.mimeType.startsWith("image/")
          ? result.mimeType
          : "image/png";
      const blob = base64ToBlob(result.imageBase64, mimeType);
      const src = await blobToDataUrl(blob);
      const generated: GeneratedImageResult = {
        id: crypto.randomUUID(),
        src,
        blob,
        prompt,
        preset: aiPreset,
        label: getAiPresetLabel(aiPreset),
        workflow: aiWorkflow,
        model: typeof result.model === "string" ? result.model : settings.ai.imageModel,
        size: typeof result.size === "string" ? result.size : aiSize,
      };

      setGeneratedImages((current) => [generated, ...current].slice(0, 6));
      await applyBaseImageSource(src);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "AI 이미지를 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.";
      setActionError(message);
    } finally {
      setGeneratingImage(false);
    }
  };

  const applyGeneratedImage = async (image: GeneratedImageResult) => {
    try {
      await applyBaseImageSource(image.src);
    } catch {
      setActionError("생성 이미지를 편집 캔버스로 불러오지 못했습니다.");
    }
  };

  const addGeneratedImageToPage = async (image: GeneratedImageResult) => {
    setSaving(true);
    try {
      await onSave({
        blob: image.blob,
        previewUrl: image.src,
        destination: "draft",
      });
      setActionError("");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const addShapeLayer = () => {
    pushHistory();
    const layer: ImageLayer = {
      id: crypto.randomUUID(),
      kind: "shape",
      name: "Text cover",
      x: 80,
      y: 80,
      size: 360,
      height: 90,
      color: pickedColor,
      opacity: 94,
    };
    setLayers((current) => {
      if (!selectedLayerId || !selectedLayer || selectedLayer.kind !== "text") {
        return [...current, layer];
      }

      const index = current.findIndex((item) => item.id === selectedLayerId);
      if (index < 0) return [...current, layer];

      const next = [...current];
      next.splice(index, 0, layer);
      return next;
    });
    setSelectedLayerId(layer.id);
    setCropTarget(null);
  };

  const removeSelectedLayer = () => {
    if (!selectedLayerId || selectedLayer?.locked) return;
    pushHistory();
    setLayers((current) => current.filter((layer) => layer.id !== selectedLayerId));
    setSelectedLayerId(null);
    setCropTarget(null);
  };

  const moveSelectedLayer = (direction: "up" | "down") => {
    if (!selectedLayerId || selectedLayerIndex < 0 || selectedLayer?.locked) return;

    const targetIndex = direction === "up" ? selectedLayerIndex + 1 : selectedLayerIndex - 1;
    if (targetIndex < 0 || targetIndex >= layers.length) return;

    pushHistory();
    setLayers((current) => {
      const next = [...current];
      const [layer] = next.splice(selectedLayerIndex, 1);
      next.splice(targetIndex, 0, layer);
      return next;
    });
  };

  const toggleSelectedLayerHidden = () => {
    if (!selectedLayerId) return;
    updateLayer({ hidden: !selectedLayer?.hidden });
  };

  const toggleSelectedLayerLocked = () => {
    if (!selectedLayerId) return;
    updateLayer({ locked: !selectedLayer?.locked });
  };

  const applyShapePreset = (preset: (typeof SHAPE_LAYER_PRESETS)[number]) => {
    if (!selectedLayer || selectedLayer.kind !== "shape" || selectedLayer.locked) return;
    updateLayer(
      {
        color: preset.color,
        opacity: preset.opacity,
      },
      true
    );
  };

  const reorderLayerByIds = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const sourceIndex = layers.findIndex((layer) => layer.id === sourceId);
    const targetIndex = layers.findIndex((layer) => layer.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    pushHistory();
    setLayers((current) => {
      const next = [...current];
      const from = next.findIndex((layer) => layer.id === sourceId);
      const to = next.findIndex((layer) => layer.id === targetId);
      if (from < 0 || to < 0) return current;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        Boolean(target?.isContentEditable);

      if (
        (event.key === "Delete" || event.key === "Backspace") &&
        selectedLayerId &&
        !selectedLayer?.locked &&
        !isTypingField
      ) {
        event.preventDefault();
        removeSelectedLayer();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, selectedLayer?.locked, selectedLayerId]);

  if (!open) return null;

  const startBasePointer = (event: PointerEvent) => {
    if (!baseImage || !baseRect) return;
    event.preventDefault();
    event.stopPropagation();
    const point = getStagePoint(event);

    if (eyedropperActive) {
      void sampleColor(point);
      return;
    }

    setSelectedLayerId(null);
    if (cropTarget?.type === "base") {
      pushHistory();
      setCropDragState({
        target: { type: "base" },
        startX: point.x,
        startY: point.y,
        startCrop: { ...baseCrop },
        displayWidth: baseRect.width,
        displayHeight: baseRect.height,
      });
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const startLayerPointer = (event: PointerEvent, layer: ImageLayer) => {
    event.preventDefault();
    event.stopPropagation();
    const point = getStagePoint(event);

    if (eyedropperActive) {
      void sampleColor(point);
      return;
    }

    setSelectedLayerId(layer.id);

    if (layer.locked) {
      return;
    }

    if (layer.kind === "image" && cropTarget?.type === "layer" && cropTarget.id === layer.id) {
      pushHistory();
      setCropDragState({
        target: { type: "layer", id: layer.id },
        startX: point.x,
        startY: point.y,
        startCrop: copyCrop(layer.crop),
        displayWidth: getLayerWidth(layer),
        displayHeight: getLayerHeight(layer),
      });
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    pushHistory();
    setDragState({
      id: layer.id,
      offsetX: point.x - layer.x,
      offsetY: point.y - layer.y,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const movePointer = (event: PointerEvent) => {
    if (cropDragState) {
      const point = getStagePoint(event);
      const nextCrop = panCrop(
        cropDragState.startCrop,
        point.x - cropDragState.startX,
        point.y - cropDragState.startY,
        cropDragState.displayWidth,
        cropDragState.displayHeight
      );

      if (cropDragState.target.type === "base") {
        setBaseCrop(nextCrop);
      } else {
        updateLayerById(cropDragState.target.id, { crop: nextCrop }, false);
      }
      return;
    }

    if (!dragState) return;
    const point = getStagePoint(event);
    updateLayerById(dragState.id, {
      x: Math.round(clamp(point.x - dragState.offsetX, 0, CANVAS_WIDTH)),
      y: Math.round(clamp(point.y - dragState.offsetY, 0, CANVAS_HEIGHT)),
    });
  };

  const stopPointer = () => {
    setDragState(null);
    setCropDragState(null);
  };

  const pushWheelHistory = () => {
    const now = Date.now();
    if (now - wheelHistoryAtRef.current > 450) {
      pushHistory();
      wheelHistoryAtRef.current = now;
    }
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    const point = getStagePoint(event);
    const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08;

    if (selectedLayer && !selectedLayer.hidden && !selectedLayer.locked) {
      const bounds = {
        x: selectedLayer.x,
        y: selectedLayer.y,
        width: getLayerWidth(selectedLayer),
        height: getLayerHeight(selectedLayer),
      };

      if (isPointInRect(point, bounds)) {
        event.preventDefault();
        pushWheelHistory();

        if (
          selectedLayer.kind === "image" &&
          cropTarget?.type === "layer" &&
          cropTarget.id === selectedLayer.id
        ) {
          const anchorX = clamp((point.x - selectedLayer.x) / bounds.width, 0, 1);
          const anchorY = clamp((point.y - selectedLayer.y) / bounds.height, 0, 1);
          updateLayerById(selectedLayer.id, {
            crop: zoomCrop(copyCrop(selectedLayer.crop), factor, anchorX, anchorY),
          });
          return;
        }

        const nextSize = clamp(
          Math.round(selectedLayer.size * factor),
          selectedLayer.kind === "text" ? 12 : 40,
          selectedLayer.kind === "text" ? 160 : 1400
        );
        const nextFactor = nextSize / selectedLayer.size;
        updateLayerById(selectedLayer.id, {
          size: nextSize,
          x: Math.round(point.x - (point.x - selectedLayer.x) * nextFactor),
          y: Math.round(point.y - (point.y - selectedLayer.y) * nextFactor),
        });
        return;
      }
    }

    if (baseImage && baseRect && isPointInRect(point, baseRect)) {
      event.preventDefault();
      pushWheelHistory();

      if (cropTarget?.type === "base") {
        const anchorX = clamp((point.x - baseRect.x) / baseRect.width, 0, 1);
        const anchorY = clamp((point.y - baseRect.y) / baseRect.height, 0, 1);
        setBaseCrop((current) => zoomCrop(current, factor, anchorX, anchorY));
      } else {
        setBaseScale((current) => clamp(Math.round(current * factor), 20, 400));
      }
    }
  };

  const buildCompositeCanvas = async (scale = 1) => {
    if (!baseImage) return null;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_WIDTH * scale;
    canvas.height = CANVAS_HEIGHT * scale;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const base = await loadImage(baseImage.src);
    const rect = getBaseRect(baseImage, baseScale, baseCrop);
    if (rect) {
      const crop = clampCrop(baseCrop);
      ctx.drawImage(
        base,
        crop.x * base.width,
        crop.y * base.height,
        crop.width * base.width,
        crop.height * base.height,
        rect.x,
        rect.y,
        rect.width,
        rect.height
      );
    }

    for (const layer of layers) {
      if (layer.hidden) continue;

      if (layer.kind === "image" && layer.src) {
        const image = await loadImage(layer.src);
        const crop = clampCrop(copyCrop(layer.crop));
        ctx.drawImage(
          image,
          crop.x * image.width,
          crop.y * image.height,
          crop.width * image.width,
          crop.height * image.height,
          layer.x,
          layer.y,
          layer.size,
          getImageLayerHeight(layer)
        );
      }

      if (layer.kind === "shape") {
        ctx.globalAlpha = (layer.opacity ?? 100) / 100;
        ctx.fillStyle = layer.color || "#ffffff";
        ctx.fillRect(layer.x, layer.y, layer.size, layer.height || 80);
        ctx.globalAlpha = 1;
      }

      if (layer.kind === "text" && layer.text) {
        const lineHeight = layer.size * 1.18;
        const wrappedLines = getWrappedTextLines(layer);
        ctx.font = `700 ${layer.size}px Arial, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillStyle = layer.color || "#ffffff";
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        wrappedLines.forEach((line, index) => {
          ctx.fillText(line, layer.x, layer.y + lineHeight * index);
        });

        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }
    }

    return canvas;
  };

  const buildComposite = async () => {
    try {
      const canvas = await buildCompositeCanvas(exportScale);
      return canvas?.toDataURL("image/png") || null;
    } catch (error) {
      console.warn("Image composite build failed", error);
      setActionError(
        "외부 이미지 보안 제한 또는 캔버스 처리 오류로 저장하지 못했습니다. 다시 열어서 시도하거나 이미지를 다시 불러와 주세요."
      );
      return null;
    }
  };

  const buildCompositeBlob = async () => {
    try {
      const canvas = await buildCompositeCanvas(exportScale);
      if (!canvas) return null;
      return await canvasToBlob(canvas, "image/png");
    } catch (error) {
      console.warn("Image composite blob build failed", error);
      setActionError(
        "외부 이미지 보안 제한 또는 캔버스 처리 오류로 저장하지 못했습니다. 다시 열어서 시도하거나 이미지를 다시 불러와 주세요."
      );
      return null;
    }
  };

  const sampleColor = async (point: { x: number; y: number }) => {
    const canvas = await buildCompositeCanvas(1);
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const pixel = ctx.getImageData(
      clamp(Math.round(point.x), 0, CANVAS_WIDTH - 1),
      clamp(Math.round(point.y), 0, CANVAS_HEIGHT - 1),
      1,
      1
    ).data;
    applyPickedColor(rgbToHex(pixel[0], pixel[1], pixel[2]));
    setEyedropperActive(false);
  };

  const toggleBaseCrop = () => {
    if (!baseImage) return;
    setSelectedLayerId(null);
    setCropTarget((current) =>
      current?.type === "base" ? null : { type: "base" }
    );
  };

  const toggleLayerCrop = () => {
    if (!selectedLayer || selectedLayer.kind !== "image" || selectedLayer.locked) return;
    setCropTarget((current) =>
      current?.type === "layer" && current.id === selectedLayer.id
        ? null
        : { type: "layer", id: selectedLayer.id }
    );
  };

  const resetActiveCrop = () => {
    if (!cropTarget) return;
    pushHistory();
    if (cropTarget.type === "base") {
      setBaseCrop({ ...FULL_CROP });
    } else {
      const targetLayer = layers.find((layer) => layer.id === cropTarget.id);
      if (targetLayer?.locked) return;
      updateLayerById(cropTarget.id, { crop: { ...FULL_CROP } });
    }
  };

  const saveToContent = async () => {
    setSaving(true);
    try {
      const blob = await buildCompositeBlob();
      if (!blob) return;
      setActionError("");
      const previewUrl = URL.createObjectURL(blob);
      await onSave({ blob, previewUrl, destination: "draft" });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const downloadPng = async () => {
    const dataUrl = await buildComposite();
    if (!dataUrl) return;

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `kexport-localized-image-${CANVAS_WIDTH * exportScale}x${
      CANVAS_HEIGHT * exportScale
    }.png`;
    link.click();
    setActionError("");
  };

  const activeCropLabel =
    cropTarget?.type === "base"
      ? "기본 이미지 크롭 중"
      : cropTarget?.type === "layer"
        ? "선택 이미지 크롭 중"
        : "크롭 꺼짐";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
      <div
        className="flex min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-surface-50 shadow-2xl"
        style={{
          width: "min(1440px, calc(100vw - 24px))",
          height: "min(92vh, 900px)",
        }}
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <div>
              <h2 className="text-lg font-bold text-white">이미지 현지화 편집</h2>
              <p className="text-sm text-gray-500">
                레이어를 드래그하고, 휠로 확대/축소하며, 보이는 화면을 고해상도 PNG로 저장합니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={undo}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                작업취소
              </button>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden bg-surface-200/30 p-4 sm:p-6">
            <div
              ref={stageFrameRef}
              className={clsx(
                "relative mx-auto h-full w-full max-w-full overflow-auto rounded-xl border border-white/[0.08] bg-surface-100/40 p-6 shadow-2xl",
                eyedropperActive && "cursor-crosshair"
              )}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => void handleStageFileDrop(event)}
              onPointerMove={movePointer}
              onPointerUp={stopPointer}
              onPointerCancel={stopPointer}
              onWheel={handleWheel}
            >
              <div
                className="relative"
                style={{
                  width: Math.max(workspaceBounds.width * stageScale, CANVAS_WIDTH * stageScale),
                  height: Math.max(workspaceBounds.height * stageScale, CANVAS_HEIGHT * stageScale),
                  minWidth: "100%",
                  minHeight: "100%",
                }}
              >
              <div
                ref={stageSurfaceRef}
                className="absolute left-0 top-0 rounded-xl bg-white shadow-2xl"
                style={{
                  left: workspaceBounds.offsetX * stageScale,
                  top: workspaceBounds.offsetY * stageScale,
                  width: CANVAS_WIDTH,
                  height: CANVAS_HEIGHT,
                  transform: `scale(${stageScale})`,
                  transformOrigin: "top left",
                }}
              >
                {baseImage && baseRect ? (
                  <button
                    type="button"
                    onPointerDown={startBasePointer}
                    className={clsx(
                      "absolute select-none overflow-hidden outline-none",
                      cropTarget?.type === "base"
                        ? "cursor-grab ring-2 ring-emerald-400 active:cursor-grabbing"
                        : "cursor-default"
                    )}
                    style={{
                      left: baseRect.x,
                      top: baseRect.y,
                      width: baseRect.width,
                      height: baseRect.height,
                    }}
                  >
                    <CroppedImage
                      src={baseImage.src}
                      alt="Edit source"
                      crop={baseCrop}
                      width={baseRect.width}
                      height={baseRect.height}
                    />
                  </button>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-center text-gray-500">
                    <ImageIcon className="h-10 w-10" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium">빈 캔버스입니다</p>
                      <p className="text-xs leading-5 text-gray-500">
                        오른쪽에서 이미지를 불러오거나 현재 편집기 이미지를 가져온 뒤 AI 변형을 시작하세요.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        onClick={() => baseInputRef.current?.click()}
                        className="rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white"
                      >
                        이미지 불러오기
                      </button>
                      {initialImageSrc && (
                        <button
                          onClick={() => void loadCurrentEditorImage()}
                          className="rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white"
                        >
                          현재 본문 이미지 가져오기
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {layers.map((layer) => {
                  if (layer.hidden) return null;
                  const layerWidth = getLayerWidth(layer);
                  const layerHeight = getLayerHeight(layer);
                  const isLayerCropActive =
                    cropTarget?.type === "layer" && cropTarget.id === layer.id;
                  const isSelectedTextLayer =
                    layer.kind === "text" &&
                    selectedLayerId === layer.id &&
                    !layer.locked;

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(event) => startLayerPointer(event, layer)}
                      className={clsx(
                        "absolute select-none text-left outline-none",
                        layer.locked
                          ? "cursor-not-allowed"
                          : isLayerCropActive
                          ? "cursor-grab active:cursor-grabbing"
                          : "cursor-move",
                        selectedLayerId === layer.id && "ring-2 ring-brand-400"
                      )}
                      style={{
                        left:
                          isSelectedTextLayer
                            ? layer.x - TEXT_LAYER_FRAME
                            : layer.x,
                        top:
                          isSelectedTextLayer
                            ? layer.y - TEXT_LAYER_FRAME
                            : layer.y,
                        width:
                          isSelectedTextLayer
                            ? layerWidth + TEXT_LAYER_FRAME * 2
                            : layerWidth,
                        minHeight:
                          isSelectedTextLayer
                            ? layerHeight + TEXT_LAYER_FRAME * 2
                            : layerHeight,
                      }}
                    >
                      {layer.kind === "image" && layer.src && (
                        <CroppedImage
                          src={layer.src}
                          alt={layer.name}
                          crop={copyCrop(layer.crop)}
                          width={layerWidth}
                          height={layerHeight}
                        />
                      )}
                      {layer.kind === "shape" && (
                        <span
                          className="block w-full"
                          style={{
                            height: layer.height || 80,
                            backgroundColor: layer.color,
                            opacity: (layer.opacity ?? 100) / 100,
                          }}
                        />
                      )}
                      {layer.kind === "text" && (
                        isSelectedTextLayer ? (
                          <div className="h-full w-full bg-transparent">
                            <textarea
                              ref={textEditorRef}
                              value={layer.text || ""}
                              spellCheck={false}
                              onFocus={() => setSelectedLayerId(layer.id)}
                              onPointerDown={(event) => {
                                event.stopPropagation();
                              }}
                              onKeyDown={(event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
                                event.stopPropagation();
                              }}
                              onChange={(event) =>
                                updateLayer({ text: event.target.value }, false)
                              }
                              className="block resize-none overflow-hidden border-0 bg-transparent font-bold leading-tight text-inherit outline-none"
                              style={{
                                color: layer.color,
                                fontSize: layer.size,
                                fontFamily: "Arial, sans-serif",
                                width: layerWidth,
                                minHeight: layerHeight,
                                margin: TEXT_LAYER_FRAME,
                                textShadow: "0 3px 8px rgba(0,0,0,.45)",
                              }}
                            />
                          </div>
                        ) : (
                          <span
                            className="block whitespace-pre-wrap break-words font-bold leading-tight drop-shadow-lg"
                            style={{
                              color: layer.color,
                              fontSize: layer.size,
                              fontFamily: "Arial, sans-serif",
                              width: layerWidth,
                              minHeight: layerHeight,
                            }}
                          >
                            {getWrappedTextLines(layer).join("\n")}
                          </span>
                        )
                      )}
                      {isLayerCropActive && (
                        <span className="pointer-events-none absolute inset-0 border-2 border-emerald-400 bg-emerald-400/10">
                          <span className="absolute left-1/2 top-1/2 h-[120%] w-px -translate-x-1/2 -translate-y-1/2 bg-emerald-300/50" />
                          <span className="absolute left-1/2 top-1/2 h-px w-[120%] -translate-x-1/2 -translate-y-1/2 bg-emerald-300/50" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        </div>

        <aside className="min-h-0 w-[300px] shrink-0 overflow-y-auto border-l border-white/[0.06] p-4">
          <input
            ref={baseInputRef}
            type="file"
            accept={IMAGE_FILE_ACCEPT}
            className="sr-only"
            onChange={handleBaseImage}
          />
          <input
            ref={layerInputRef}
            type="file"
            accept={IMAGE_FILE_ACCEPT}
            className="sr-only"
            onChange={handleLayerImage}
          />

          <div className="space-y-4">
            {actionError && (
              <div className="rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-200">
                {actionError}
              </div>
            )}
            <section className="glass-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Upload className="h-4 w-4 text-brand-400" />
                <h3 className="text-sm font-semibold text-white">기본 이미지</h3>
              </div>
              <button
                onClick={() => baseInputRef.current?.click()}
                className="w-full rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/50 hover:text-white"
              >
                이미지 불러오기
              </button>
              {initialImageSrc && (
                <button
                  onClick={() => void loadCurrentEditorImage()}
                  className="mt-2 w-full rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/50 hover:text-white"
                >
                  현재 본문 이미지 가져오기
                </button>
              )}
              <p className="mt-2 text-xs leading-5 text-gray-500">
                빈 상태에서 시작합니다. 파일 선택이 불편하면 편집 캔버스로 이미지를 바로 드래그해도 됩니다.
              </p>
              <label className="mt-4 block text-xs font-medium text-gray-500">
                이미지 크기
              </label>
              <input
                type="range"
                min="20"
                max="400"
                value={baseScale}
                onPointerDown={pushHistory}
                onChange={(event) => setBaseScale(Number(event.target.value))}
                className="mt-2 w-full"
              />
              <p className="mt-1 text-xs text-gray-500">{baseScale}%</p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={toggleBaseCrop}
                  disabled={!baseImage}
                  className={clsx(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    cropTarget?.type === "base"
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/[0.08] bg-surface-100/50 text-gray-300 hover:bg-surface-200/50 hover:text-white"
                  )}
                >
                  <Crop className="h-3.5 w-3.5" />
                  자르기
                </button>
                <button
                  onClick={() => {
                    pushHistory();
                    setBaseScale(100);
                    setBaseCrop({ ...FULL_CROP });
                  }}
                  disabled={!baseImage}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  초기화
                </button>
              </div>
            </section>

            <section className="glass-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <h3 className="text-sm font-semibold text-white">통합 AI 광고 이미지 생성</h3>
              </div>
              <p className="mb-3 text-xs leading-5 text-gray-500">
                제품 이미지가 있으면 Image API 편집 경로로 변형하고, 없으면 새 광고컷 생성 경로로 자동 전환합니다.
              </p>
              <div className="mb-3 grid grid-cols-2 gap-2">
                {AI_IMAGE_WORKFLOWS.map((workflow) => (
                  <button
                    key={workflow.id}
                    type="button"
                    onClick={() => setAiWorkflow(workflow.id)}
                    disabled={workflow.id === "reference" && !baseImage}
                    className={clsx(
                      "rounded-xl border px-3 py-2 text-left text-xs transition-all disabled:cursor-not-allowed disabled:opacity-40",
                      aiWorkflow === workflow.id
                        ? "border-brand-300/40 bg-brand-500/15 text-brand-100"
                        : "border-white/[0.08] bg-surface-100/40 text-gray-400 hover:text-gray-200"
                    )}
                  >
                    <span className="block font-semibold">{workflow.label}</span>
                    <span className="mt-1 block leading-5 text-[11px] text-gray-500">
                      {workflow.description}
                    </span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {AI_IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => setAiPreset(preset.id)}
                    className={clsx(
                      "rounded-xl border px-3 py-2 text-left text-xs transition-all",
                      aiPreset === preset.id
                        ? "border-amber-300/40 bg-amber-400/10 text-amber-100"
                        : "border-white/[0.08] bg-surface-100/40 text-gray-400 hover:text-gray-200"
                    )}
                  >
                    <span className="block font-medium">{preset.label}</span>
                    <span className="mt-1 block leading-5 text-[11px] text-gray-500">
                      {preset.description}
                    </span>
                  </button>
                ))}
              </div>
              <label className="mt-4 block text-xs font-medium text-gray-500">
                상세 프롬프트
              </label>
              <textarea
                value={aiPrompt}
                onChange={(event) => setAiPrompt(event.target.value)}
                rows={5}
                placeholder="예: 말레이시아용 모바일 배너. 파우더가 물과 만나 거품으로 바뀌는 장면, 사용법 단계 설명, 피부가 맑아 보이는 인상, CTA 공간 확보."
                className="mt-1 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm leading-5 text-gray-200 outline-none focus:border-brand-500/40"
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="block text-xs font-medium text-gray-500">
                  출력 비율
                  <select
                    value={aiSize}
                    onChange={(event) => setAiSize(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
                  >
                    <option value="1024x1536">모바일 세로 4:5</option>
                    <option value="1536x1024">가로 배너</option>
                    <option value="1024x1024">정사각형</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-gray-500">
                  품질
                  <select
                    value={aiQuality}
                    onChange={(event) =>
                      setAiQuality(event.target.value as "low" | "medium" | "high")
                    }
                    className="mt-1 w-full rounded-lg border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
                  >
                    <option value="low">빠르게</option>
                    <option value="medium">균형</option>
                    <option value="high">고품질</option>
                  </select>
                </label>
              </div>
              <p className="mt-2 text-xs leading-5 text-gray-500">
                선택한 국가 언어와 카테고리를 반영합니다. 제품 이미지 기반 변형은 패키지 아이덴티티를 유지하고, 새 광고 이미지 생성은 상세페이지용 고급 광고컷을 새로 만듭니다.
              </p>
              <button
                onClick={generateAiImage}
                disabled={generatingImage}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-2 text-sm font-semibold text-surface-900 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generatingImage ? "AI 이미지 생성 중..." : aiWorkflow === "reference" ? "제품 이미지로 광고컷 재생성" : "새 광고 이미지 생성"}
              </button>

              {generatedImages.length > 0 && (
                <div className="mt-4 space-y-3">
                  {generatedImages.map((image) => (
                    <div
                      key={image.id}
                      className="overflow-hidden rounded-xl border border-white/[0.08] bg-surface-100/40"
                    >
                      <img
                        src={image.src}
                        alt={image.label}
                        className="h-36 w-full object-cover"
                      />
                      <div className="space-y-2 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">
                            {image.label}
                          </span>
                          <span className="text-[11px] text-gray-500">
                            {image.workflow === "reference" ? "제품 기반" : "새 이미지"} · {image.size}
                          </span>
                        </div>
                        <p className="line-clamp-3 text-[11px] leading-5 text-gray-500">
                          {image.prompt}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => void applyGeneratedImage(image)}
                            className="rounded-lg border border-white/[0.08] bg-surface-200/50 px-3 py-2 text-xs font-medium text-gray-200 hover:bg-surface-200/80"
                          >
                            캔버스로 불러오기
                          </button>
                          <button
                            onClick={() => void addGeneratedImageToPage(image)}
                            disabled={saving}
                            className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            초안 하단에 추가
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="glass-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Layers className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">레이어</h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={addTextLayer}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/50 hover:text-white"
                >
                  <Type className="h-4 w-4" />
                  글씨
                </button>
                <button
                  onClick={addShapeLayer}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/50 hover:text-white"
                >
                  <Square className="h-4 w-4" />
                  가림
                </button>
                <button
                  onClick={() => layerInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-sm text-gray-300 hover:bg-surface-200/50 hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                  이미지
                </button>
              </div>

              {selectedLayer && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => moveSelectedLayer("up")}
                    disabled={selectedLayerIndex >= layers.length - 1}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    위 레이어로
                  </button>
                  <button
                    onClick={() => moveSelectedLayer("down")}
                    disabled={selectedLayerIndex <= 0}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                    아래 레이어로
                  </button>
                </div>
              )}

              {layers.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="px-1 text-[11px] leading-5 text-gray-500">
                    목록 위쪽일수록 화면의 위 레이어입니다.
                  </p>
                  {[...layers].reverse().map((layer) => (
                    <div
                      key={layer.id}
                      draggable
                      onDragStart={() => setDraggedLayerId(layer.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        if (draggedLayerId) {
                          reorderLayerByIds(draggedLayerId, layer.id);
                        }
                        setDraggedLayerId(null);
                      }}
                      onDragEnd={() => setDraggedLayerId(null)}
                      className={clsx(
                        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs",
                        draggedLayerId === layer.id && "border border-brand-400/40",
                        selectedLayerId === layer.id
                          ? "bg-brand-500/15 text-brand-300"
                          : "bg-surface-100/40 text-gray-400 hover:text-gray-200"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLayerId(layer.id);
                          if (cropTarget?.type === "base") setCropTarget(null);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <GripVertical className="h-3.5 w-3.5 shrink-0 text-gray-600" />
                        {layer.kind === "text" ? (
                          <Type className="h-3.5 w-3.5 shrink-0" />
                        ) : layer.kind === "shape" ? (
                          <Square className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {layer.text || layer.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedLayerId(layer.id);
                          updateLayerById(layer.id, { hidden: !layer.hidden }, true);
                        }}
                        className="rounded-md p-1 text-gray-500 hover:bg-white/[0.06] hover:text-white"
                        title={layer.hidden ? "레이어 보이기" : "레이어 숨기기"}
                      >
                        {layer.hidden ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedLayerId(layer.id);
                          updateLayerById(layer.id, { locked: !layer.locked }, true);
                        }}
                        className="rounded-md p-1 text-gray-500 hover:bg-white/[0.06] hover:text-white"
                        title={layer.locked ? "잠금 해제" : "잠금"}
                      >
                        {layer.locked ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="glass-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Pipette className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-semibold text-white">색상 추출</h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="h-8 w-10 rounded-lg border border-white/[0.12]"
                  style={{ backgroundColor: pickedColor }}
                />
                <button
                  onClick={() => setEyedropperActive((current) => !current)}
                  disabled={!baseImage}
                  className={clsx(
                    "flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    eyedropperActive
                      ? "border-cyan-300/50 bg-cyan-400/15 text-cyan-200"
                      : "border-white/[0.08] bg-surface-100/50 text-gray-300 hover:bg-surface-200/50 hover:text-white"
                  )}
                >
                  {eyedropperActive ? "캔버스에서 색 선택 중" : "스포이드 켜기"}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                색을 클릭하면 선택한 글씨/가림 레이어에 바로 적용됩니다.
              </p>
            </section>

            {selectedLayer && (
              <section className="glass-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-semibold text-white">레이어 조절</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={toggleSelectedLayerHidden}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-white/[0.06] hover:text-white"
                      title={selectedLayer.hidden ? "Show layer" : "Hide layer"}
                    >
                      {selectedLayer.hidden ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={toggleSelectedLayerLocked}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-white/[0.06] hover:text-white"
                      title={selectedLayer.locked ? "Unlock layer" : "Lock layer"}
                    >
                      {selectedLayer.locked ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <Unlock className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={removeSelectedLayer}
                      disabled={selectedLayer.locked}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mb-3 inline-flex items-center gap-1.5 text-xs text-gray-500">
                  <Move className="h-3.5 w-3.5" />
                  드래그로 이동하고, 휠로 확대/축소할 수 있습니다.
                </p>

                <p className="mb-3 text-[11px] leading-5 text-gray-500">
                  {selectedLayer.locked
                    ? "This layer is locked. Unlock it to move or edit it."
                    : selectedLayer.hidden
                      ? "This layer is hidden. Show it again to see it on the canvas."
                      : "This layer is editable."}
                </p>

                {selectedLayer.kind === "text" && (
                  <>
                    <label className="text-xs font-medium text-gray-500">문구</label>
                    <textarea
                      value={selectedLayer.text || ""}
                      onFocus={pushHistory}
                      disabled={selectedLayer.locked}
                      onChange={(event) =>
                        updateLayer({ text: event.target.value }, false)
                      }
                      rows={4}
                      className="mt-1 w-full resize-y rounded-lg border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm leading-5 text-gray-200 outline-none focus:border-brand-500/40 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </>
                )}

                {(selectedLayer.kind === "text" || selectedLayer.kind === "shape") && (
                  <>
                    <label className="mt-3 block text-xs font-medium text-gray-500">
                      색상
                    </label>
                    <input
                      type="color"
                      value={selectedLayer.color || "#ffffff"}
                      disabled={selectedLayer.locked}
                      onPointerDown={pushHistory}
                      onChange={(event) => {
                        setPickedColor(event.target.value);
                        updateLayer({ color: event.target.value }, false);
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-white/[0.06] bg-surface-100/50 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </>
                )}

                {selectedLayer.kind === "image" && (
                  <div className="mt-3 rounded-xl border border-white/[0.06] bg-surface-100/40 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-500">
                        이미지 자르기
                      </span>
                      <span className="text-[11px] text-gray-600">{activeCropLabel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={toggleLayerCrop}
                        disabled={selectedLayer.locked}
                        className={clsx(
                          "flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40",
                          cropTarget?.type === "layer" &&
                            cropTarget.id === selectedLayer.id
                            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                            : "border-white/[0.08] bg-surface-100/50 text-gray-300 hover:bg-surface-200/50 hover:text-white"
                        )}
                      >
                        <Crop className="h-3.5 w-3.5" />
                        크롭 모드
                      </button>
                      <button
                        onClick={resetActiveCrop}
                        disabled={
                          !(
                            cropTarget?.type === "layer" &&
                            cropTarget.id === selectedLayer.id
                          )
                        }
                        className="flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-surface-100/50 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        크롭 해제
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      크롭 모드에서 드래그하면 보이는 영역이 이동하고, 휠을 돌리면
                      보이는 영역이 확대/축소됩니다.
                    </p>
                  </div>
                )}

                {selectedLayer.kind === "shape" && (
                  <div className="mt-3">
                    <span className="text-xs font-medium text-gray-500">가림 프리셋</span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {SHAPE_LAYER_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => applyShapePreset(preset)}
                          disabled={selectedLayer.locked}
                          className="rounded-lg border border-white/[0.08] bg-surface-100/50 px-2 py-2 text-[11px] font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedLayer.kind === "shape" && (
                  <label className="mt-3 block text-xs font-medium text-gray-500">
                    투명도
                    <input
                      type="range"
                      min="20"
                      max="100"
                      value={selectedLayer.opacity ?? 100}
                      disabled={selectedLayer.locked}
                      onPointerDown={pushHistory}
                      onChange={(event) =>
                        updateLayer({ opacity: Number(event.target.value) }, false)
                      }
                      className="mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </label>
                )}

                {[
                  {
                    label: "가로 위치",
                    key: "x",
                    min: 0,
                    max: CANVAS_WIDTH,
                    value: selectedLayer.x,
                  },
                  {
                    label: "세로 위치",
                    key: "y",
                    min: 0,
                    max: CANVAS_HEIGHT,
                    value: selectedLayer.y,
                  },
                  {
                    label:
                      selectedLayer.kind === "text"
                        ? "글씨 크기"
                        : selectedLayer.kind === "shape"
                          ? "가림 폭"
                          : "이미지 크기",
                    key: "size",
                    min: selectedLayer.kind === "text" ? 12 : 40,
                    max: selectedLayer.kind === "text" ? 160 : 1400,
                    value: selectedLayer.size,
                  },
                  ...(selectedLayer.kind === "text"
                    ? [
                        {
                          label: "텍스트 폭",
                          key: "width",
                          min: 80,
                          max: 980,
                          value: getTextLayerWidth(selectedLayer),
                        },
                      ]
                    : []),
                  ...(selectedLayer.kind === "shape"
                    ? [
                        {
                          label: "가림 높이",
                          key: "height",
                          min: 20,
                          max: 480,
                          value: selectedLayer.height || 80,
                        },
                      ]
                    : []),
                ].map((control) => (
                  <label
                    key={control.key}
                    className="mt-3 block text-xs font-medium text-gray-500"
                  >
                    {control.label}
                    <input
                      type="range"
                      min={control.min}
                      max={control.max}
                      value={control.value}
                      disabled={selectedLayer.locked}
                      onPointerDown={pushHistory}
                      onChange={(event) =>
                        updateLayer(
                          { [control.key]: Number(event.target.value) },
                          false
                        )
                      }
                      className="mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </label>
                ))}
              </section>
            )}

            <section className="glass-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Download className="h-4 w-4 text-brand-300" />
                <h3 className="text-sm font-semibold text-white">PNG 저장 품질</h3>
              </div>
              <label className="block text-xs font-medium text-gray-500">
                저장 해상도
              </label>
              <select
                value={exportScale}
                onChange={(event) => setExportScale(Number(event.target.value))}
                className="mt-2 w-full rounded-lg border border-white/[0.06] bg-surface-100/50 px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-500/40"
              >
                <option value={2}>고해상도 2x ({CANVAS_WIDTH * 2}x{CANVAS_HEIGHT * 2})</option>
                <option value={3}>초고해상도 3x ({CANVAS_WIDTH * 3}x{CANVAS_HEIGHT * 3})</option>
                <option value={4}>인쇄급 4x ({CANVAS_WIDTH * 4}x{CANVAS_HEIGHT * 4})</option>
              </select>
              <p className="mt-2 text-xs text-gray-500">
                현재 저장 크기: {CANVAS_WIDTH * exportScale} x{" "}
                {CANVAS_HEIGHT * exportScale}px
              </p>
            </section>

            <button
              onClick={downloadPng}
              disabled={!baseImage}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-4 py-2.5 text-sm font-semibold text-gray-300 transition-all hover:bg-surface-200/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              보이는 그대로 PNG 저장
            </button>

            <button
              onClick={saveToContent}
              disabled={!baseImage || saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl gradient-bg px-4 py-3 text-sm font-semibold text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110 disabled:cursor-not-allowed disabled:bg-surface-300 disabled:text-gray-500 disabled:shadow-none"
            >
              <Save className="h-4 w-4" />
              {saving ? "저장 중..." : "보이는 그대로 초안 하단에 적용"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
