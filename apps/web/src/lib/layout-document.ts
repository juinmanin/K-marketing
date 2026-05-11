export type LayoutMode = "stack" | "columns" | "grid";

export type LayoutTextTag =
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "li"
  | "figcaption"
  | "a";

export interface LayoutTextBlock {
  id: string;
  kind: "text";
  tag: LayoutTextTag;
  text: string;
  href?: string;
  label: string;
  className?: string;
  color?: string;
  backgroundColor?: string;
  fontSize?: number;
  fontFamily?: string;
  widthPercent?: number;
}

export interface LayoutImageOverlay {
  id: string;
  text: string;
  label: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
}

export interface LayoutImageBlock {
  id: string;
  kind: "image";
  src: string;
  alt: string;
  caption?: string;
  label: string;
  className?: string;
  widthPercent: number;
  borderRadius?: number;
  objectFit?: "contain" | "cover";
  overlays?: LayoutImageOverlay[];
}

export type LayoutBlock = LayoutTextBlock | LayoutImageBlock;

export interface LayoutSection {
  id: string;
  label: string;
  variant: "hero" | "card" | "visual" | "section";
  layout: LayoutMode;
  backgroundColor?: string;
  borderColor?: string;
  gap?: number;
  gridColumns?: number;
  columnRatios?: [number, number];
  blocks: LayoutBlock[];
}

export interface LayoutDocument {
  version: "kexport-layout-v1";
  locale: string;
  sourceHash: string;
  sections: LayoutSection[];
}

export interface RenderLayoutDocumentOptions {
  articleClass?: string;
  draftMode?: boolean;
  locale?: string;
  version?: string;
  metaDescription?: string;
  projectId?: string;
}

const TEXT_SELECTOR = "h1,h2,h3,p,li,figcaption,a,strong,span";

const NANUM_FONT_IMPORT =
  '@import url("https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&family=Nanum+Gothic:wght@400;700;800&family=Nanum+Gothic+Coding&family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Pen+Script&display=swap");';

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function styleMap(element: Element) {
  const raw = element.getAttribute("style") || "";
  return raw
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const [key, ...rest] = part.split(":");
      if (!key || rest.length === 0) return acc;
      acc[key.trim().toLowerCase()] = rest.join(":").trim();
      return acc;
    }, {});
}

function parsePx(value?: string) {
  if (!value) return undefined;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseInteger(value?: string) {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parsePercent(value?: string) {
  if (!value) return undefined;
  if (!value.trim().endsWith("%")) return undefined;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeTag(tagName: string): LayoutTextTag {
  const lower = tagName.toLowerCase();
  if (lower === "h1" || lower === "h2" || lower === "h3") return lower;
  if (lower === "li" || lower === "figcaption" || lower === "a") return lower;
  return "p";
}

function getTextLabel(element: HTMLElement) {
  if (element.classList.contains("cta")) return "CTA 버튼";
  if (element.classList.contains("eyebrow")) return "상단 라벨";
  if (element.classList.contains("lead")) return "설명 문구";
  if (element.tagName.toLowerCase() === "figcaption") return "이미지 캡션";
  return element.tagName.toLowerCase();
}

function getSectionLabel(element: HTMLElement) {
  if (element.classList.contains("hero")) return "히어로 섹션";
  if (element.classList.contains("market-card")) return "메시지 카드";
  if (element.tagName.toLowerCase() === "figure") return "비주얼 섹션";
  return "기본 섹션";
}

function inferVariant(element: HTMLElement): LayoutSection["variant"] {
  if (element.classList.contains("hero")) return "hero";
  if (element.classList.contains("market-card")) return "card";
  if (element.tagName.toLowerCase() === "figure" || element.querySelector("img")) {
    return "visual";
  }
  return "section";
}

function inferLayout(element: HTMLElement, variant: LayoutSection["variant"]): LayoutMode {
  if (
    element.dataset.kexportLayoutMode === "columns" ||
    element.dataset.kexportLayoutMode === "grid" ||
    element.dataset.kexportLayoutMode === "stack"
  ) {
    return element.dataset.kexportLayoutMode as LayoutMode;
  }

  if (variant === "visual") return "stack";
  return "stack";
}

function normalizeGap(value: number | undefined, layout: LayoutMode) {
  const fallback = layout === "stack" ? 16 : layout === "columns" ? 18 : 16;
  return Math.min(48, Math.max(8, Math.round(value || fallback)));
}

function normalizeGridColumns(value: number | undefined) {
  return Math.min(4, Math.max(2, Math.round(value || 2)));
}

function normalizeColumnRatios(
  value: [number, number] | number[] | undefined
): [number, number] {
  const first = Math.min(70, Math.max(30, Math.round(value?.[0] || 50)));
  return [first, 100 - first];
}

function inferGap(element: HTMLElement, layout: LayoutMode) {
  const styles = styleMap(element);
  return normalizeGap(
    parseInteger(element.dataset.kexportGap) || parsePx(styles.gap),
    layout
  );
}

function inferGridColumns(element: HTMLElement) {
  return normalizeGridColumns(parseInteger(element.dataset.kexportGridColumns));
}

function inferColumnRatios(element: HTMLElement) {
  const raw = element.dataset.kexportColumnRatios || "";
  const [first, second] = raw
    .split(",")
    .map((value) => Number.parseInt(value.trim(), 10))
    .filter(Number.isFinite);

  if (typeof first === "number" && typeof second === "number" && first + second > 0) {
    const normalizedFirst = Math.round((first / (first + second)) * 100);
    return normalizeColumnRatios([normalizedFirst, 100 - normalizedFirst]);
  }

  return normalizeColumnRatios(undefined);
}

function createTextBlock(
  element: HTMLElement,
  container?: HTMLElement
): LayoutTextBlock | null {
  const text = compactText(element.textContent || "");
  if (!text) return null;

  const styles = styleMap(element);
  const containerStyles = container ? styleMap(container) : undefined;

  return {
    id: createId("text"),
    kind: "text",
    tag: normalizeTag(element.tagName),
    text,
    href: element.tagName.toLowerCase() === "a" ? element.getAttribute("href") || "#" : undefined,
    label: getTextLabel(element),
    className: element.className || undefined,
    color: styles.color,
    backgroundColor: styles["background-color"] || styles.background,
    fontSize: parsePx(styles["font-size"]),
    fontFamily: styles["font-family"],
    widthPercent: parsePercent(styles.width) || parsePercent(containerStyles?.width),
  };
}

function createImageOverlay(element: HTMLElement): LayoutImageOverlay {
  const styles = styleMap(element);
  return {
    id: element.dataset.kexportOverlay || createId("overlay"),
    text: (element.textContent || "").replace(/\r/g, ""),
    label: "오버레이 문구",
    xPercent: Math.min(90, Math.max(0, parsePercent(styles.left) || 8)),
    yPercent: Math.min(90, Math.max(0, parsePercent(styles.top) || 8)),
    widthPercent: Math.min(80, Math.max(20, parsePercent(styles.width) || 42)),
    fontSize: parsePx(styles["font-size"]),
    fontFamily: styles["font-family"],
    color: styles.color,
    backgroundColor: styles["background-color"] || styles.background,
  };
}

function createImageBlock(
  image: HTMLImageElement,
  caption?: string,
  container?: HTMLElement
): LayoutImageBlock {
  const styles = styleMap(image);
  const containerStyles = container ? styleMap(container) : undefined;
  const widthPercent =
    parsePercent(styles.width) || parsePercent(containerStyles?.width) || 100;
  const overlays =
    container
      ? Array.from(container.querySelectorAll("[data-kexport-overlay]"))
          .filter(
            (node) =>
              node instanceof HTMLElement &&
              node.closest("[data-layout-block]") === container
          )
          .map((node) => createImageOverlay(node as HTMLElement))
      : [];

  return {
    id: createId("image"),
    kind: "image",
    src: image.getAttribute("src") || "",
    alt: image.getAttribute("alt") || "Product image",
    caption: caption ? compactText(caption) : undefined,
    label: "이미지",
    className: image.className || undefined,
    widthPercent,
    borderRadius: parsePx(styles["border-radius"]),
    objectFit:
      styles["object-fit"] === "cover"
        ? "cover"
        : styles["object-fit"] === "contain"
          ? "contain"
          : undefined,
    overlays: overlays.length ? overlays : undefined,
  };
}

function extractBlocksFromElement(element: HTMLElement, blocks: LayoutBlock[]) {
  if (element.dataset.layoutBlock || element.dataset.kexportBlock) {
    if (element.classList.contains("kexport-block-text")) {
      const textNode = element.querySelector(TEXT_SELECTOR) as HTMLElement | null;
      if (!textNode) return;
      const block = createTextBlock(textNode, element);
      if (block) blocks.push(block);
      return;
    }

    if (element.classList.contains("kexport-block-image")) {
      const image = element.querySelector("img") as HTMLImageElement | null;
      if (!image) return;
      const caption = element.querySelector("figcaption");
      blocks.push(createImageBlock(image, caption?.textContent || undefined, element));
      return;
    }
  }

  if (element.tagName.toLowerCase() === "img") {
    blocks.push(createImageBlock(element as HTMLImageElement));
    return;
  }

  if (element.tagName.toLowerCase() === "figure") {
    const directImage = element.querySelector("img") as HTMLImageElement | null;
    const caption = element.querySelector("figcaption");
    if (directImage) {
      blocks.push(createImageBlock(directImage, caption?.textContent || undefined, element));
    }

    Array.from(element.children).forEach((child) => {
      const lower = child.tagName.toLowerCase();
      if (
        lower === "img" ||
        lower === "figcaption" ||
        child.classList.contains("kexport-image-stage") ||
        child.hasAttribute("data-kexport-overlay")
      ) {
        return;
      }
      extractBlocksFromElement(child as HTMLElement, blocks);
    });
    return;
  }

  if (element.matches(TEXT_SELECTOR)) {
    const block = createTextBlock(element);
    if (block) blocks.push(block);
    return;
  }

  if (element.tagName.toLowerCase() === "ul" || element.tagName.toLowerCase() === "ol") {
    Array.from(element.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      const block = createTextBlock(child);
      if (block) blocks.push(block);
    });
    return;
  }

  Array.from(element.children).forEach((child) => {
    if (child instanceof HTMLElement) {
      extractBlocksFromElement(child, blocks);
    }
  });
}

function emptyDocument(locale = "generic"): LayoutDocument {
  return {
    version: "kexport-layout-v1",
    locale,
    sourceHash: "empty",
    sections: [
      {
        id: createId("section"),
        label: "기본 섹션",
        variant: "section",
        layout: "stack",
        blocks: [
          {
            id: createId("text"),
            kind: "text",
            tag: "p",
            text: "콘텐츠를 불러오지 못했습니다.",
            label: "기본 문구",
          },
        ],
      },
    ],
  };
}

export function createLayoutDocumentHash(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return `${value.length}-${Math.abs(hash)}`;
}

export function cloneLayoutDocument(document: LayoutDocument): LayoutDocument {
  return JSON.parse(JSON.stringify(document)) as LayoutDocument;
}

export function normalizeLayoutDocument(document: LayoutDocument): LayoutDocument {
  const normalized = cloneLayoutDocument(document);
  normalized.version = "kexport-layout-v1";
  normalized.sections = (normalized.sections || [])
    .map((section) => ({
      ...section,
      id: section.id || createId("section"),
      label: section.label || "섹션",
      variant: section.variant || "section",
      layout:
        section.layout === "columns" || section.layout === "grid" || section.layout === "stack"
          ? section.layout
          : "stack",
      gap: normalizeGap(section.gap, section.layout || "stack"),
      gridColumns: normalizeGridColumns(section.gridColumns),
      columnRatios: normalizeColumnRatios(section.columnRatios),
      blocks: (section.blocks || []).map((block) =>
        block.kind === "image"
          ? {
              ...block,
              id: block.id || createId("image"),
              label: block.label || "이미지",
              widthPercent: Math.min(180, Math.max(20, Math.round(block.widthPercent || 100))),
              overlays: (block.overlays || []).map((overlay) => ({
                ...overlay,
                id: overlay.id || createId("overlay"),
                label: overlay.label || "오버레이 문구",
                text: overlay.text || "",
                xPercent: Math.min(90, Math.max(0, Math.round(overlay.xPercent || 8))),
                yPercent: Math.min(90, Math.max(0, Math.round(overlay.yPercent || 8))),
                widthPercent: Math.min(80, Math.max(20, Math.round(overlay.widthPercent || 42))),
                fontSize: overlay.fontSize
                  ? Math.min(72, Math.max(12, Math.round(overlay.fontSize)))
                  : undefined,
              })),
            }
          : {
              ...block,
              id: block.id || createId("text"),
              label: block.label || "문구",
              text: block.text || "",
            }
      ),
    }))
    .filter((section) => section.blocks.length > 0);

  if (normalized.sections.length === 0) {
    return emptyDocument(document.locale);
  }

  return normalized;
}

export function buildLayoutDocumentFromHtml(html: string, locale = "generic"): LayoutDocument {
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return emptyDocument(locale);
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div id="root">${html || EMPTY_HTML}</div>`, "text/html");
  const root = (parsed.getElementById("root") || parsed.body) as HTMLElement;
  const article = (root.querySelector("article") as HTMLElement | null) || root;

  const sections: LayoutSection[] = [];
  Array.from(article.children).forEach((child) => {
    if (!(child instanceof HTMLElement)) return;

    const blocks: LayoutBlock[] = [];
    extractBlocksFromElement(child, blocks);
    if (blocks.length === 0) return;

    const styles = styleMap(child);
    const variant = inferVariant(child);
    sections.push({
      id: createId("section"),
      label: getSectionLabel(child),
      variant,
      layout: inferLayout(child, variant),
      backgroundColor: styles["background-color"] || styles.background,
      borderColor: styles["border-color"],
      gap: inferGap(child, inferLayout(child, variant)),
      gridColumns: inferGridColumns(child),
      columnRatios: inferColumnRatios(child),
      blocks,
    });
  });

  const document =
    sections.length > 0
      ? {
          version: "kexport-layout-v1" as const,
          locale,
          sourceHash: createLayoutDocumentHash(html),
          sections,
        }
      : emptyDocument(locale);

  return normalizeLayoutDocument(document);
}

function renderTextContent(text: string) {
  return escapeHtml(text).replace(/\n/g, "<br />");
}

function sectionShellStyle(section: LayoutSection) {
  const styles = [
    "position:relative",
    "margin:0 0 28px",
    "padding:20px",
    "border-radius:18px",
  ];

  if (section.variant === "hero") {
    styles.push("background:#f7f7ff");
    styles.push(`border-left:6px solid ${section.borderColor || "#6d5dfc"}`);
  } else if (section.variant === "card") {
    styles.push("background:#f8fafc");
    styles.push("border:1px solid #e5e7eb");
  } else {
    styles.push(`background:${section.backgroundColor || "#ffffff"}`);
  }

  if (section.backgroundColor && section.variant !== "hero" && section.variant !== "card") {
    styles.push(`background:${section.backgroundColor}`);
  }

  return styles.join(";");
}

function sectionGridStyle(section: LayoutSection) {
  const gap = normalizeGap(section.gap, section.layout);
  if (section.layout === "columns") {
    const [left, right] = normalizeColumnRatios(section.columnRatios);
    return `display:grid;grid-template-columns:minmax(0,${left}fr) minmax(0,${right}fr);gap:${gap}px;align-items:start;`;
  }

  if (section.layout === "grid") {
    const columns = normalizeGridColumns(section.gridColumns);
    return `display:grid;grid-template-columns:repeat(${columns},minmax(0,1fr));gap:${gap}px;align-items:start;`;
  }

  return `display:flex;flex-direction:column;gap:${gap}px;`;
}

function renderTextBlock(block: LayoutTextBlock) {
  const tag = block.tag === "a" ? "a" : block.tag;
  const styles = [
    block.fontSize ? `font-size:${block.fontSize}px` : "",
    block.fontFamily ? `font-family:${escapeHtml(block.fontFamily)}` : "",
    block.color ? `color:${block.color}` : "",
    block.backgroundColor ? `background:${block.backgroundColor}` : "",
    block.widthPercent ? `width:${block.widthPercent}%` : "",
    tag === "a" ? "display:inline-block" : "",
    tag === "a" ? "border-radius:999px" : "",
    tag === "a" ? "padding:10px 18px" : "",
    tag === "a" ? "font-weight:700" : "",
    tag === "a" ? "text-decoration:none" : "",
  ]
    .filter(Boolean)
    .join(";");

  const href = tag === "a" ? ` href="${escapeHtml(block.href || "#contact")}"` : "";

  return `<div class="kexport-block kexport-block-text" data-layout-block="${block.id}" style="width:${Math.min(
    100,
    Math.max(20, Math.round(block.widthPercent || 100))
  )}%;"><${tag}${href}${
    block.className ? ` class="${escapeHtml(block.className)}"` : ""
  } style="${styles}">${renderTextContent(block.text)}</${tag}></div>`;
}

function renderImageBlock(block: LayoutImageBlock) {
  const figureStyle = `margin:0;width:${Math.min(
    180,
    Math.max(20, Math.round(block.widthPercent || 100))
  )}%;`;
  const imgStyle = [
    "width:100%",
    "height:auto",
    "display:block",
    `object-fit:${block.objectFit || "contain"}`,
    block.borderRadius ? `border-radius:${block.borderRadius}px` : "border-radius:16px",
  ]
    .filter(Boolean)
    .join(";");
  const overlays = (block.overlays || [])
    .map((overlay) => {
      const overlayStyles = [
        `position:absolute`,
        `left:${Math.min(90, Math.max(0, Math.round(overlay.xPercent || 8)))}%`,
        `top:${Math.min(90, Math.max(0, Math.round(overlay.yPercent || 8)))}%`,
        `width:${Math.min(80, Math.max(20, Math.round(overlay.widthPercent || 42)))}%`,
        `font-size:${Math.min(72, Math.max(12, Math.round(overlay.fontSize || 20)))}px`,
        overlay.fontFamily ? `font-family:${escapeHtml(overlay.fontFamily)}` : "",
        `color:${overlay.color || "#ffffff"}`,
        overlay.backgroundColor ? `background:${overlay.backgroundColor}` : "",
        "padding:8px 12px",
        "border-radius:14px",
        "line-height:1.28",
        "font-weight:700",
        "white-space:pre-wrap",
        "box-sizing:border-box",
      ]
        .filter(Boolean)
        .join(";");

      return `<div class="kexport-image-overlay" data-kexport-overlay="${escapeHtml(
        overlay.id
      )}" style="${overlayStyles}">${renderTextContent(overlay.text)}</div>`;
    })
    .join("");

  return `<figure class="kexport-block kexport-block-image" data-layout-block="${block.id}" style="${figureStyle}"><div class="kexport-image-stage" style="position:relative;width:100%"><img src="${escapeHtml(
    block.src
  )}" alt="${escapeHtml(block.alt)}" style="${imgStyle}" />${overlays}</div>${
    block.caption
      ? `<figcaption style="margin-top:8px;color:#64748b;font-size:13px;">${renderTextContent(
          block.caption
        )}</figcaption>`
      : ""
  }</figure>`;
}

function renderSectionBlocks(section: LayoutSection) {
  const textBlocks = section.blocks.filter(
    (block): block is LayoutTextBlock => block.kind === "text"
  );
  const imageBlocks = section.blocks.filter(
    (block): block is LayoutImageBlock => block.kind === "image"
  );

  if (section.variant === "hero" && textBlocks.length > 0 && imageBlocks.length > 0) {
    const overlayGap = normalizeGap(section.gap, "stack");
    return `<div class="kexport-hero-stage" style="position:relative;overflow:hidden;border-radius:24px;min-height:520px;background:linear-gradient(135deg,#eef2ff 0%,#ffffff 58%,#eef7ff 100%);box-shadow:0 24px 54px rgba(15,23,42,0.10);"><div class="kexport-hero-media" style="min-height:520px;display:flex;align-items:stretch;justify-content:center;padding:0;">${imageBlocks
      .map((block) => renderImageBlock(block))
      .join("")}</div><div class="kexport-hero-overlay" style="position:absolute;left:28px;top:28px;bottom:28px;display:flex;align-items:flex-start;max-width:min(440px,calc(100% - 56px));z-index:2;"><div class="kexport-hero-panel" style="display:flex;flex-direction:column;gap:${overlayGap}px;width:min(440px,100%);padding:0;border-radius:0;background:transparent;backdrop-filter:none;box-shadow:none;">${textBlocks
      .map((block) => renderTextBlock(block))
      .join("")}</div></div></div>`;
  }

  const blocks = section.blocks
    .map((block) =>
      block.kind === "image" ? renderImageBlock(block) : renderTextBlock(block)
    )
    .join("");

  return `<div class="kexport-layout-grid" style="${sectionGridStyle(section)}">${blocks}</div>`;
}

export function renderLayoutDocumentToHtml(
  document: LayoutDocument,
  options: RenderLayoutDocumentOptions = {}
) {
  const normalized = normalizeLayoutDocument(document);
  const sections = normalized.sections
    .map((section) => {
      return `<section class="kexport-layout-section ${
        section.variant
      }" data-kexport-layout-mode="${section.layout}" data-kexport-gap="${normalizeGap(
        section.gap,
        section.layout
      )}" data-kexport-grid-columns="${normalizeGridColumns(
        section.gridColumns
      )}" data-kexport-column-ratios="${normalizeColumnRatios(section.columnRatios).join(
        ","
      )}" style="${sectionShellStyle(
        section
      )}">${renderSectionBlocks(section)}</section>`;
    })
    .join("");

  const locale = options.locale || normalized.locale;
  const version = options.version || "v10-hybrid-layout-idb";
  const articleClass = options.articleClass || "kexport-page";
  const versionAttr = options.draftMode
    ? `data-kexport-draft-locale="${escapeHtml(locale)}" data-kexport-draft-version="${escapeHtml(
        version
      )}"`
    : `data-kexport-locale="${escapeHtml(locale)}" data-kexport-version="${escapeHtml(
        version
      )}"`;
  const metaAttr = options.metaDescription
    ? ` data-kexport-meta-description="${escapeHtml(options.metaDescription)}"`
    : "";
  const projectAttr = options.projectId
    ? ` data-kexport-project-id="${escapeHtml(options.projectId)}"`
    : "";

  const html = `<style data-kexport-fonts>${NANUM_FONT_IMPORT}</style><article class="${escapeHtml(articleClass)}" ${versionAttr}${projectAttr}${metaAttr}>${sections}</article>`;

  return html;
}

export function updateFirstHeadingInLayout(document: LayoutDocument, headline: string) {
  const next = cloneLayoutDocument(document);
  for (const section of next.sections) {
    const heading = section.blocks.find(
      (block): block is LayoutTextBlock =>
        block.kind === "text" && (block.tag === "h1" || block.tag === "h2")
    );
    if (heading) {
      heading.tag = "h1";
      heading.text = headline;
      return next;
    }
  }

  if (next.sections[0]) {
    next.sections[0].blocks.unshift({
      id: createId("text"),
      kind: "text",
      tag: "h1",
      text: headline,
      label: "헤드라인",
    });
  }

  return next;
}

export function appendImageBlockToLayout(
  document: LayoutDocument,
  src: string,
  alt = "Localized edited product image"
) {
  const next = cloneLayoutDocument(document);
  const visualSection = next.sections.find((section) => section.variant === "visual");

  const block: LayoutImageBlock = {
    id: createId("image"),
    kind: "image",
    src,
    alt,
    label: "추가 이미지",
    widthPercent: 100,
    borderRadius: 16,
    objectFit: "contain",
  };

  if (visualSection) {
    visualSection.blocks.push(block);
    return next;
  }

  next.sections.push({
    id: createId("section"),
    label: "추가 이미지 섹션",
    variant: "visual",
    layout: "stack",
    blocks: [block],
  });

  return next;
}

const EMPTY_HTML = "<p>Preview content is empty.</p>";
