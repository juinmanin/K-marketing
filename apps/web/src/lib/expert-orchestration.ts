import type { KexportSettings } from "./settings";
import type { LinkExtract, ProjectInputState, LocalizedContext } from "./project-workspace";

export type ExpertRoleId =
  | "orchestrator"
  | "market-strategist"
  | "copywriter"
  | "design-director"
  | "compliance-reviewer"
  | "quality-lead"
  | "publishing-producer";

export interface ExpertRole {
  id: ExpertRoleId;
  name: string;
  focus: string;
  primaryOutputs: string[];
}

export const EXPERT_ROLES = [
  {
    id: "orchestrator",
    name: "Orchestrator",
    focus: "Coordinate the full export workflow and resolve dependencies between experts.",
    primaryOutputs: ["work plan", "handoff order", "decision log"],
  },
  {
    id: "market-strategist",
    name: "Market Strategist",
    focus: "Translate source material into a localized market brief and audience fit.",
    primaryOutputs: ["market brief", "audience segments", "positioning notes"],
  },
  {
    id: "copywriter",
    name: "Copywriter",
    focus: "Shape the message hierarchy, product story, CTA, and channel copy.",
    primaryOutputs: ["copy strategy", "headline angles", "post copy"],
  },
  {
    id: "design-director",
    name: "Design Director",
    focus: "Define visual direction, layout priorities, and image treatment guidance.",
    primaryOutputs: ["design directives", "layout rules", "visual hierarchy"],
  },
  {
    id: "compliance-reviewer",
    name: "Compliance Reviewer",
    focus: "Check claims, localization risk, and publication readiness constraints.",
    primaryOutputs: ["compliance notes", "claim warnings", "required checks"],
  },
  {
    id: "quality-lead",
    name: "Quality Lead",
    focus: "Score the plan, spot gaps, and recommend fixes before publishing.",
    primaryOutputs: ["quality checklist", "scores", "gating verdict"],
  },
  {
    id: "publishing-producer",
    name: "Publishing Producer",
    focus: "Package the deliverables for posting and channel-specific release.",
    primaryOutputs: ["posting package", "asset list", "action items"],
  },
] as const satisfies readonly ExpertRole[];

export interface ExpertAssignment {
  role: ExpertRoleId;
  owner: string;
  deliverables: string[];
  status: "pending" | "ready" | "blocked";
}

export interface MarketBrief {
  locale: LocalizedContext["locale"];
  market: string;
  language: string;
  summary: string;
  productContext: string;
  sourceSignals: string[];
  constraints: string[];
  opportunityAngles: string[];
}

export interface AudienceFit {
  segments: string[];
  primaryNeed: string;
  trustSignals: string[];
  fitScore: number;
  rationale: string;
}

export interface DesignDirectives {
  visualTone: string;
  layoutPriority: string[];
  colorDirection: string[];
  typographyDirection: string[];
  imageDirection: string[];
  componentNotes: string[];
}

export interface CopyStrategy {
  tone: string;
  headlineAngles: string[];
  keyMessages: string[];
  proofPoints: string[];
  callToAction: string;
  channelNotes: string[];
}

export interface QualityCheckItem {
  id: string;
  label: string;
  score: number;
  weight: number;
  status: "pass" | "watch" | "needs-work";
  note: string;
}

export interface QualityChecklist {
  totalScore: number;
  verdict: "ready" | "revise" | "blocked";
  items: QualityCheckItem[];
}

export interface PostingPackage {
  platforms: string[];
  recommendedFormat: string;
  exportFormats: string[];
  assetNeeds: string[];
  hashtagTarget: number;
  launchSequence: string[];
}

export interface ActionItem {
  owner: ExpertRoleId | "team";
  task: string;
  priority: "high" | "medium" | "low";
}

export interface ExpertOrchestrationPlan {
  context: LocalizedContext;
  experts: ExpertAssignment[];
  marketBrief: MarketBrief;
  audienceFit: AudienceFit;
  designDirectives: DesignDirectives;
  copyStrategy: CopyStrategy;
  qualityChecklist: QualityChecklist;
  postingPackage: PostingPackage;
  actionItems: ActionItem[];
}

function getContext(
  settings: KexportSettings,
  localizedContext?: LocalizedContext
): LocalizedContext {
  if (localizedContext) return localizedContext;

  const countryCode = settings.projectDefaults.countryCode || "US";
  const countryName =
    countryCode === "MY"
      ? "Malaysia"
      : countryCode === "JP"
      ? "Japan"
      : countryCode === "US"
      ? "United States"
      : settings.projectDefaults.contentLanguage || "target market";
  const category = settings.projectDefaults.categoryName || "product";
  const subcategory = settings.projectDefaults.subcategories?.[0] || category;
  const brandName = settings.brandGuide.brandName || "KExport";

  if (countryCode === "MY") {
    return {
      locale: "ms-MY",
      market: countryName,
      language: "Bahasa Melayu",
      category,
      subcategory,
      tone: "profesional dan boleh dipercayai",
      currency: settings.projectDefaults.currency || "MYR",
      compliance:
        "Semak dakwaan produk, label bahan, status halal jika berkaitan, dan garis panduan pengiklanan tempatan sebelum diterbitkan.",
      cta: "Hubungi kami untuk kerjasama eksport dan pengedaran di Malaysia.",
      brandName,
      brandColor: settings.brandGuide.primaryColor || "#6d5dfc",
    };
  }

  if (countryCode === "JP") {
    return {
      locale: "ja-JP",
      market: countryName,
      language: "日本語",
      category,
      subcategory,
      tone: "信頼感があり、簡潔で明瞭",
      currency: settings.projectDefaults.currency || "JPY",
      compliance:
        "公開前に商品表示、表現規制、ローカルな広告ガイドラインを確認してください。",
      cta: settings.brandGuide.defaultCta || "お問い合わせください。",
      brandName,
      brandColor: settings.brandGuide.primaryColor || "#6d5dfc",
    };
  }

  return {
    locale: countryCode === "US" ? "en-US" : "generic",
    market: countryName,
    language: settings.projectDefaults.contentLanguage || "English",
    category,
    subcategory,
    tone: "professional and trustworthy",
    currency: settings.projectDefaults.currency || "USD",
    compliance:
      "Review product claims, labeling, and market-specific advertising rules before publishing.",
    cta: settings.brandGuide.defaultCta || "Contact us for export partnership.",
    brandName,
    brandColor: settings.brandGuide.primaryColor || "#6d5dfc",
  };
}

function deriveSourceSignals(extracts: LinkExtract[], input: ProjectInputState) {
  const sources = extracts.filter((extract) => extract.ok);
  const imageCount = extracts.reduce((total, extract) => total + extract.images.length, 0);
  const linkCount = input.links.length;
  const fileCount = input.files.length;
  return {
    sources,
    imageCount,
    linkCount,
    fileCount,
  };
}

function hasKorean(value: string | undefined) {
  return Boolean(value && /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(value));
}

function cleanSourceTitle(value: string | undefined, fallback: string) {
  const title = value?.replace(/\s+/g, " ").trim();
  if (!title || hasKorean(title)) return fallback;
  return title;
}

function buildMarketBrief(
  context: LocalizedContext,
  settings: KexportSettings,
  input: ProjectInputState,
  extracts: LinkExtract[]
): MarketBrief {
  const primaryLink = extracts[0];
  const sourceSignals = [
    `${extracts.length} link extract(s) provided`,
    `${input.files.length} uploaded file(s)`,
    `${input.links.length} stored input link(s)`,
    primaryLink?.title
      ? `primary title: ${cleanSourceTitle(primaryLink.title, primaryLink.host)}`
      : undefined,
  ].filter((item): item is string => Boolean(item));

  const categoryPhrase =
    context.locale === "ms-MY"
      ? `${context.category} untuk pasaran ${context.market}`
      : context.locale === "ja-JP"
      ? `${context.market}向けの${context.category}`
      : `${context.category} for ${context.market}`;

  const summary =
    context.locale === "ms-MY"
      ? `Pasaran ini memerlukan mesej yang meyakinkan, bukti yang jelas, dan bahasa yang sesuai untuk ${context.market}.`
      : context.locale === "ja-JP"
      ? `${context.market}では、信頼感、分かりやすさ、そして商品価値を素早く伝える構成が重要です。`
      : `This market responds to clear value framing, credible proof, and a polished export-ready presentation.`;

  return {
    locale: context.locale,
    market: context.market,
    language: context.language,
    summary,
    productContext: `${settings.brandGuide.brandName || "KExport"}: ${categoryPhrase}`,
    sourceSignals,
    constraints: [
      context.compliance,
      settings.inputPipeline.fallbackToManualInput
        ? "Manual fallback is enabled if source extraction is incomplete."
        : "Manual fallback is disabled, so source completeness matters more.",
    ],
    opportunityAngles:
      context.locale === "ms-MY"
        ? [
            "Terjemahkan manfaat produk ke dalam gaya hidup tempatan.",
            "Gunakan visual yang bersih dengan hierarki teks yang jelas.",
            "Tekankan keyakinan, kualiti, dan kebolehpercayaan pembekalan.",
          ]
        : context.locale === "ja-JP"
        ? [
            "Lifestyle fit should lead the message before technical detail.",
            "Use a restrained, precise visual system with strong credibility cues.",
            "Prioritize proof, consistency, and premium presentation.",
          ]
        : [
            "Lead with buyer relevance before technical detail.",
            "Use a clean hierarchy that supports quick scanning.",
            "Emphasize trust, sourcing confidence, and conversion clarity.",
          ],
  };
}

function buildAudienceFit(context: LocalizedContext, input: ProjectInputState, extracts: LinkExtract[]): AudienceFit {
  const sourceStats = deriveSourceSignals(extracts, input);
  const fitScore = Math.max(
    40,
    Math.min(
      98,
      48 +
        sourceStats.sources.length * 12 +
        sourceStats.imageCount * 3 +
        Math.min(sourceStats.linkCount, 4) * 4 +
        (sourceStats.fileCount > 0 ? 6 : 0)
    )
  );

  return {
    segments:
      context.locale === "ms-MY"
        ? [
            `Pengedar dan pembeli di ${context.market}`,
            "Pembeli yang mencari kualiti premium dan nilai praktikal",
            "Pasukan pemasaran yang memerlukan bahan siap terbit",
          ]
        : context.locale === "ja-JP"
        ? [
            `${context.market}の販売代理店`,
            "品質と信頼を重視する購買担当者",
            "すぐに使える販促素材を求めるマーケティングチーム",
          ]
        : [
            `${context.market} distributors and buyers`,
            "Quality-first shoppers who need a clear value story",
            "Marketing teams that need publish-ready assets quickly",
          ],
    primaryNeed:
      context.locale === "ms-MY"
        ? "Mesej yang jelas tentang manfaat, kebolehpercayaan, dan kesesuaian pasaran."
        : context.locale === "ja-JP"
        ? "商品の価値、信頼性、そして市場適合を短時間で理解できること。"
        : "A concise value story that is easy to trust and easy to publish.",
    trustSignals:
      context.locale === "ms-MY"
        ? [
            "Rujukan sumber yang boleh disahkan",
            "Nada profesional yang konsisten",
            "Pematuhan terhadap garis panduan pasaran tempatan",
          ]
        : context.locale === "ja-JP"
        ? [
            "検証できるソース参照",
            "一貫したトーンと表現",
            "ローカルな表示ルールへの配慮",
          ]
        : [
            "Verifiable source references",
            "Consistent professional tone",
            "Market-specific compliance awareness",
          ],
    fitScore,
    rationale:
      context.locale === "ms-MY"
        ? "Kombinasi pautan sumber, fail yang dimuat naik, dan tetapan pasaran memberi asas yang cukup kuat untuk bahan yang boleh diterbitkan."
        : context.locale === "ja-JP"
        ? "ソース、アップロード済みファイル、そして市場設定がそろっているため、公開に向けた素材化が進めやすいです。"
        : "The current sources, uploads, and market settings are enough to produce a credible publish-ready plan.",
  };
}

function buildDesignDirectives(context: LocalizedContext, settings: KexportSettings, extracts: LinkExtract[]): DesignDirectives {
  const imageCount = extracts.reduce((total, extract) => total + extract.images.length, 0);
  const format = settings.social.imageFormat;
  const formatNote =
    format === "story" ? "vertical story-first composition" : format === "wide" ? "wide-banner composition" : "square social composition";

  return {
    visualTone:
      context.locale === "ms-MY"
        ? "Bersih, meyakinkan, dan berlapis dengan keutamaan pada kebolehbacaan."
        : context.locale === "ja-JP"
        ? "整然として信頼感があり、読みやすさを最優先にする。"
        : "Clean, credible, and structured with readability first.",
    layoutPriority:
      context.locale === "ms-MY"
        ? [
            "Hero yang jelas dengan tajuk utama dan sokongan ringkas",
            "Blok bukti atau faedah selepas hero",
            "Galeri visual yang mudah diimbas",
          ]
        : [
            "Clear hero with a strong headline and short support copy",
            "Proof or benefit blocks immediately after the hero",
            "An easy-to-scan visual gallery",
          ],
    colorDirection: [
      `Use the brand color ${settings.brandGuide.primaryColor || "#6d5dfc"} as the primary accent.`,
      "Balance with neutral surfaces and one secondary accent for emphasis.",
      "Avoid overloaded gradients or decorative noise.",
    ],
    typographyDirection: [
      "Use a bold but compact headline treatment.",
      "Keep body copy short and scannable.",
      "Reserve the strongest contrast for the CTA and proof labels.",
    ],
    imageDirection:
      imageCount > 0
        ? [
            "Lead with the strongest extracted product image.",
            "Crop for the target format before publishing.",
            "Add localized overlays only where they improve clarity.",
          ]
        : [
            "Use a clean fallback visual if no source images are available.",
            "Keep the frame product-focused and avoid generic stock styling.",
            "Prepare space for localized text overlays.",
          ],
    componentNotes: [
      `Preferred format: ${formatNote}.`,
      "Keep CTA visible without competing with the product claim.",
      "Use a consistent card rhythm for proof points, never dense text walls.",
    ],
  };
}

function buildCopyStrategy(context: LocalizedContext, settings: KexportSettings, extracts: LinkExtract[]): CopyStrategy {
  const primary = extracts[0];
  const sourceTitle = cleanSourceTitle(primary?.title, "");

  const headlineAngles =
    context.locale === "ms-MY"
      ? [
          sourceTitle ? `${sourceTitle} untuk pembeli ${context.market}` : `${context.subcategory} yang disesuaikan untuk ${context.market}`,
          "Tunjukkan nilai premium tanpa bahasa yang berlebihan",
          "Kukuhkan keyakinan dengan cerita produk yang ringkas",
        ]
      : context.locale === "ja-JP"
      ? [
          sourceTitle ? `${sourceTitle}を${context.market}向けに訴求` : `${context.market}向けに最適化された${context.subcategory}`,
          "過剰表現を避けて価値を端的に伝える",
          "短いストーリーで信頼を積み上げる",
        ]
      : [
          sourceTitle ? `${sourceTitle} for ${context.market}` : `${context.subcategory} tailored for ${context.market}`,
          "Show premium value without overclaiming",
          "Build trust with a concise product narrative",
        ];

  const proofPoints = extracts.length
    ? extracts
        .slice(0, 3)
        .map((item) =>
          item.ok
            ? cleanSourceTitle(item.title, item.host)
            : `${item.host} source requires rewriting`
        )
    : [settings.projectDefaults.complianceFocus || context.compliance];

  return {
    tone: context.tone,
    headlineAngles,
    keyMessages:
      context.locale === "ms-MY"
        ? [
            `Tumpukan pada manfaat sebenar untuk pengguna di ${context.market}.`,
            "Gunakan istilah yang mudah, jelas, dan sesuai dengan pasaran tempatan.",
            "Ulang satu janji utama di seluruh saluran supaya mesej kekal konsisten.",
          ]
        : context.locale === "ja-JP"
        ? [
            `${context.market}の利用者にとっての実利を中心に置く。`,
            "短く明確な表現で、商品価値を素早く伝える。",
            "主要メッセージを全チャネルで統一する。",
          ]
        : [
            `Focus on what matters most to buyers in ${context.market}.`,
            "Use plain, precise language that avoids inflated claims.",
            "Keep the core promise consistent across every channel.",
          ],
    proofPoints,
    callToAction: context.cta,
    channelNotes: [
      `Hashtag target: ${settings.social.hashtagCount} tag(s).`,
      `Primary image format: ${settings.social.imageFormat}.`,
      `Include short-form support: ${settings.social.includeShorts ? "yes" : "no"}.`,
    ],
  };
}

function buildQualityChecklist(
  context: LocalizedContext,
  settings: KexportSettings,
  input: ProjectInputState,
  extracts: LinkExtract[]
): QualityChecklist {
  const sourceStats = deriveSourceSignals(extracts, input);

  const items: QualityCheckItem[] = [
    {
      id: "source-coverage",
      label: "Source coverage",
      score: Math.min(100, 50 + sourceStats.sources.length * 15 + sourceStats.fileCount * 4),
      weight: 25,
      status: sourceStats.sources.length > 0 ? "pass" : "needs-work",
      note:
        sourceStats.sources.length > 0
          ? "There is enough source material to ground the plan."
          : "Add at least one verifiable source link or supporting file.",
    },
    {
      id: "visual-readiness",
      label: "Visual readiness",
      score: Math.min(100, 45 + sourceStats.imageCount * 10 + (settings.inputPipeline.extractImages ? 8 : 0)),
      weight: 20,
      status: sourceStats.imageCount > 0 ? "pass" : "watch",
      note:
        sourceStats.imageCount > 0
          ? "Extracted images provide a usable starting point."
          : "No source images were detected; design will need a fallback visual.",
    },
    {
      id: "copy-fit",
      label: "Copy fit",
      score: context.locale === "ja-JP" ? 86 : context.locale === "ms-MY" ? 88 : 84,
      weight: 20,
      status: "pass",
      note: "The copy strategy can be localized without changing the product core.",
    },
    {
      id: "compliance",
      label: "Compliance readiness",
      score: context.locale === "generic" ? 74 : 82,
      weight: 20,
      status: settings.projectDefaults.complianceFocus ? "pass" : "watch",
      note:
        settings.projectDefaults.complianceFocus
          ? settings.projectDefaults.complianceFocus
          : "No compliance focus was provided; add market-specific checks before publishing.",
    },
    {
      id: "publishing-fit",
      label: "Publishing fit",
      score: Math.min(100, 58 + settings.social.platforms.length * 6 + (settings.social.includeShorts ? 4 : 0)),
      weight: 15,
      status: settings.social.platforms.length > 0 ? "pass" : "needs-work",
      note:
        settings.social.platforms.length > 0
          ? "The selected channels are ready for packaging."
          : "No publishing channels are selected yet.",
    },
  ];

  const weightedScore = Math.round(
    items.reduce((total, item) => total + item.score * (item.weight / 100), 0)
  );

  const verdict: QualityChecklist["verdict"] =
    weightedScore >= 85
      ? "ready"
      : weightedScore >= 70
      ? "revise"
      : "blocked";

  return {
    totalScore: weightedScore,
    verdict,
    items,
  };
}

function buildPostingPackage(settings: KexportSettings, extracts: LinkExtract[], context: LocalizedContext): PostingPackage {
  const primary = extracts[0];
  return {
    platforms: settings.social.platforms.length > 0 ? settings.social.platforms : ["Facebook", "Instagram", "LinkedIn"],
    recommendedFormat:
      settings.social.imageFormat === "story"
        ? "Vertical story post with concise copy"
        : settings.social.imageFormat === "wide"
        ? "Wide hero post with supporting caption"
        : "Square product post with stacked message hierarchy",
    exportFormats: settings.export.formats.length > 0 ? settings.export.formats : ["HTML", "PDF", "DOCX"],
    assetNeeds: [
      primary?.images?.length ? "Primary product image" : "Fallback product visual",
      "Localized headline and subtitle",
      "Compliance-reviewed caption text",
      "Channel-specific CTA",
    ],
    hashtagTarget: settings.social.hashtagCount,
    launchSequence:
      context.locale === "ms-MY"
        ? [
            "Semak pematuhan dan kebenaran tuntutan",
            "Sahkan visual dan teks tempatan",
            "Jana aset eksport untuk saluran terpilih",
          ]
        : context.locale === "ja-JP"
        ? [
            "Confirm compliance and claim support",
            "Approve visuals and localized copy",
            "Render the export package for chosen channels",
          ]
        : [
            "Confirm compliance and claim support",
            "Approve visuals and localized copy",
            "Render the export package for chosen channels",
          ],
  };
}

function buildActionItems(
  context: LocalizedContext,
  quality: QualityChecklist,
  extracts: LinkExtract[]
): ActionItem[] {
  const items: ActionItem[] = [
    {
      owner: "orchestrator",
      task: "Confirm the final workflow order and lock the content source set.",
      priority: "high",
    },
    {
      owner: "market-strategist",
      task: `Refine the market brief for ${context.market} and finalize audience fit.`,
      priority: "high",
    },
    {
      owner: "copywriter",
      task: "Shape the headline set, proof points, and CTA for the selected channels.",
      priority: "high",
    },
    {
      owner: "design-director",
      task: "Apply the layout and visual direction to the chosen export format.",
      priority: "medium",
    },
    {
      owner: "compliance-reviewer",
      task: "Review claims, labels, and localized wording before publication.",
      priority: quality.items.some((item) => item.id === "compliance" && item.status !== "pass") ? "high" : "medium",
    },
    {
      owner: "quality-lead",
      task:
        quality.verdict === "blocked"
          ? "Resolve the blocking checklist items before handoff."
          : "Sanity-check the plan and verify the score profile.",
      priority: quality.verdict === "blocked" ? "high" : "medium",
    },
    {
      owner: "publishing-producer",
      task:
        extracts.length > 0
          ? "Package the final assets and schedule the channel-specific release set."
          : "Prepare the publish package once source assets are confirmed.",
      priority: "medium",
    },
  ];

  if (quality.totalScore < 80) {
    items.push({
      owner: "team",
      task: "Tighten the weakest checklist areas before release.",
      priority: "high",
    });
  }

  return items;
}

function buildExpertAssignments(
  context: LocalizedContext,
  quality: QualityChecklist,
  extracts: LinkExtract[],
  input: ProjectInputState
): ExpertAssignment[] {
  const hasSources = extracts.length > 0 || input.files.length > 0;
  return [
    {
      role: "orchestrator",
      owner: "workflow",
      deliverables: ["sequence map", "handoff order", "risk flags"],
      status: hasSources ? "ready" : "blocked",
    },
    {
      role: "market-strategist",
      owner: context.market,
      deliverables: ["localized market brief", "audience segments", "positioning thesis"],
      status: hasSources ? "ready" : "blocked",
    },
    {
      role: "copywriter",
      owner: "content",
      deliverables: ["copy strategy", "headline angles", "CTA set"],
      status: quality.items.some((item) => item.id === "copy-fit" && item.status === "pass") ? "ready" : "pending",
    },
    {
      role: "design-director",
      owner: "visual",
      deliverables: ["design directives", "layout notes", "image treatment guidance"],
      status: extracts.some((item) => item.images.length > 0) ? "ready" : "pending",
    },
    {
      role: "compliance-reviewer",
      owner: "policy",
      deliverables: ["claim review", "localized compliance notes", "publication constraints"],
      status: quality.items.some((item) => item.id === "compliance" && item.status === "pass") ? "ready" : "pending",
    },
    {
      role: "quality-lead",
      owner: "qa",
      deliverables: ["quality checklist", "scorecard", "release verdict"],
      status: quality.verdict === "ready" ? "ready" : "pending",
    },
    {
      role: "publishing-producer",
      owner: "release",
      deliverables: ["posting package", "asset list", "action items"],
      status: quality.verdict === "blocked" ? "blocked" : "pending",
    },
  ];
}

export function buildExpertOrchestrationPlan(
  settings: KexportSettings,
  input: ProjectInputState,
  extracts: LinkExtract[],
  localizedContext?: LocalizedContext
): ExpertOrchestrationPlan {
  const context = getContext(settings, localizedContext);
  const marketBrief = buildMarketBrief(context, settings, input, extracts);
  const audienceFit = buildAudienceFit(context, input, extracts);
  const designDirectives = buildDesignDirectives(context, settings, extracts);
  const copyStrategy = buildCopyStrategy(context, settings, extracts);
  const qualityChecklist = buildQualityChecklist(context, settings, input, extracts);
  const postingPackage = buildPostingPackage(settings, extracts, context);
  const experts = buildExpertAssignments(context, qualityChecklist, extracts, input);
  const actionItems = buildActionItems(context, qualityChecklist, extracts);

  return {
    context,
    experts,
    marketBrief,
    audienceFit,
    designDirectives,
    copyStrategy,
    qualityChecklist,
    postingPackage,
    actionItems,
  };
}
