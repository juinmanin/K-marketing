const scenario = {
  company: "Incellderm Export Lab",
  brand: "INCELLSHOP",
  product: "Incellderm Dermatology First Package",
  category: "cosmetics",
  market: "United States",
  language: "English",
  targetCustomer: "women looking for a premium daily skincare routine",
  specs: [
    "Korean skincare package",
    "Sensitive-skin friendly positioning",
    "Daily moisturizing routine",
    "Export packaging and local label review required",
  ],
  usp: [
    "Premium Korean beauty identity",
    "Clear product-first visual story",
    "Buyer-ready trust information and partnership path",
  ],
  trust: {
    origin: "Korea",
    certifications: "Cosmetic documentation to be shared after review",
    testReports: "Skin irritation or product test documents if available",
    moq: "To be discussed by channel",
    leadTime: "To be confirmed by volume",
    oemOdm: "Available after specification review",
  },
  platforms: ["Facebook", "Instagram", "Threads", "X", "YouTube Shorts", "LinkedIn", "TikTok"],
};

const bannedMetaPhrases = [
  "should",
  "instructions",
  "strategy notes",
  "the post should",
  "engagement objective",
  "참여 유도",
  "포스팅의 내용을 설명",
];

const platformSignals = {
  Facebook: /\b(comment|question|inquiry|messenger|community)\b|\?/i,
  Instagram: /\b(save|share|carousel|slide|4:5)\b/i,
  Threads: /\b(reply|conversation|thought|ask)\b/i,
  X: /\b(repost|compact|brief|one clear reason)\b/i,
  "YouTube Shorts": /\b(0-3s|step|shorts|watch|storyboard|retention)\b/i,
  LinkedIn: /\b(buyer|distribution|retail|partnership|moq|documentation|lead-time)\b/i,
  TikTok: /\b(0-3s|pov|creator|trend|fast cuts|comments)\b/i,
};

function detailPageDraft() {
  return {
    h1: "A premium Korean skincare ritual for a clearer first impression",
    h2: [
      "Why buyers can understand the value quickly",
      "Consumer-facing beauty message",
      "Trust and export readiness",
      "Product visual directions",
      "Before publishing",
    ],
    imageBanners: [
      {
        role: "Hero banner",
        copy: "A cleaner daily ritual for fresher-looking skin.",
        visual: "Product bottle first, soft studio light, short copy on transparent overlay.",
      },
      {
        role: "Routine banner",
        copy: "Simple care, polished every day.",
        visual: "Hands, texture, clean vanity scene, no Korean text.",
      },
      {
        role: "Trust banner",
        copy: "Made in Korea. Prepared for global retail review.",
        visual: "Product plus proof-card layout, buyer-friendly whitespace.",
      },
    ],
  };
}

function socialDraft(platform) {
  const base = {
    hashtags: `#KBeauty #KoreanSkincare #ExportReady #${platform.replace(/\s+/g, "")}`,
    schedule: platform.includes("Shorts") || platform === "TikTok"
      ? "2 times per week / evening peak time"
      : "2-3 times per week / lunch or evening",
  };

  if (platform === "Facebook") {
    return {
      ...base,
      hook: "What do you check first before trying a new skincare routine?",
      caption:
        "A daily skincare product has to feel easy to understand before people ask for details.\n\nThis Korean skincare package presents a clean first impression, a premium routine mood, and buyer-ready product information in one flow.\n\nWhich point matters most to you: texture, origin, routine fit, or price?",
      visualPrompt:
        "Create a premium Facebook feed image with product-first composition, one conversational question, clean background, and no Korean text.",
    };
  }

  if (platform === "Instagram") {
    return {
      ...base,
      hook: "Save this for your next skincare shelf refresh.",
      caption:
        "Small daily rituals can make a product feel more memorable.\n\nSlide 1: product-first hero.\nSlide 2: soft daily routine moment.\nSlide 3: one clear benefit and CTA.\n\nSave it if your routine needs a cleaner first impression.",
      visualPrompt:
        "Create a 4:5 Instagram carousel cover with premium skincare lighting, large product hero, minimal overlay copy, and save-friendly composition.",
    };
  }

  if (platform === "LinkedIn") {
    return {
      ...base,
      hook: "Korean skincare package prepared for US retail and distribution review.",
      caption:
        "This product story separates consumer appeal from buyer review points.\n\nConsumer value: a premium daily skincare ritual.\nBuyer value: origin, product documentation, packaging discussion, MOQ and lead-time review.\n\nFor retail, distribution, or partnership inquiries, contact us for product details.",
      visualPrompt:
        "Create a clean LinkedIn B2B product brief image with product hero, three buyer proof points, restrained premium palette, and partnership CTA.",
    };
  }

  if (platform === "TikTok") {
    return {
      ...base,
      hook: "A skincare discovery in the first 3 seconds.",
      caption:
        "0-3s: open with a fast routine problem.\n3-7s: show the Korean skincare package close-up.\n7-12s: show texture, hand movement, and product detail.\n12-15s: close with a comment-friendly question.",
      visualPrompt:
        "Create a 9:16 TikTok ad storyboard with trend-paced cuts, product close-ups, routine transition, readable English captions, and no Korean text.",
    };
  }

  if (platform === "YouTube Shorts") {
    return {
      ...base,
      hook: "A cleaner skincare routine, shown step by step.",
      caption:
        "0-3s: show the finished premium routine mood.\n3-8s: explain the product in one simple visual step.\n8-13s: show close-up texture and package detail.\n13-18s: close with a clear CTA.",
      visualPrompt:
        "Create a 9:16 YouTube Shorts ad storyboard with clear educational pacing, product close-ups, step-by-step captions, and no Korean text.",
    };
  }

  if (platform === "Threads") {
    return {
      ...base,
      hook: "A product detail people notice twice: clean, clear, easy to ask about.",
      caption:
        "The best product post does not need to explain everything.\n\nIt needs one clear reason to reply.\n\nWhat would you ask first before trying this?",
      visualPrompt:
        "Create a minimal Threads-friendly product card with one product image, one conversational question, and generous whitespace.",
    };
  }

  return {
    ...base,
    hook: "One Korean skincare product, one reason to look closer.",
    caption:
      "A premium daily routine works best when the first benefit is clear.\n\nWould you try it for texture, routine fit, or brand story?",
    visualPrompt:
      "Create a compact X feed product card with a product hero, two bold keywords, and repost-friendly composition.",
  };
}

function tradeDocs() {
  return [
    "Buyer outreach email",
    "Quotation and PI preparation",
    "Pre-shipment checklist",
    "Trust information block",
    "Buyer follow-up message",
  ];
}

function operations() {
  return [
    "가입/회사 기본 정보 확인",
    "제품 링크와 이미지 소스 정리",
    "상세페이지 현지화본 검수",
    "SNS 채널별 게시물 생성/저장",
    "무역서류 패키지 완성",
    "게시/제안 후속조치",
    "출하 전 품질/규제 체크",
  ];
}

function containsHangul(value) {
  return /[\u3131-\u318e\uac00-\ud7a3]/.test(value);
}

function hasBannedMeta(value) {
  const lower = value.toLowerCase();
  return bannedMetaPhrases.some((phrase) => lower.includes(phrase.toLowerCase()));
}

const detail = detailPageDraft();
const socials = Object.fromEntries(scenario.platforms.map((platform) => [platform, socialDraft(platform)]));
const checks = [
  {
    name: "detail-page-structure",
    ok: detail.h1 && detail.h2.length >= 4 && detail.imageBanners.length >= 3,
    detail: `H1 1, H2 ${detail.h2.length}, image banners ${detail.imageBanners.length}`,
  },
  {
    name: "social-platform-coverage",
    ok: Object.keys(socials).length === scenario.platforms.length,
    detail: `${Object.keys(socials).length}/${scenario.platforms.length} platforms`,
  },
  {
    name: "social-platform-differentiation",
    ok: new Set(Object.values(socials).map((draft) => draft.hook)).size === scenario.platforms.length,
    detail: "Every platform has a distinct hook.",
  },
  {
    name: "social-platform-playbook-signals",
    ok: Object.entries(socials).every(([platform, draft]) =>
      platformSignals[platform].test(`${draft.hook}\n${draft.caption}\n${draft.visualPrompt}`)
    ),
    detail: "Every platform includes its own structural cues, CTA style, or visual format.",
  },
  {
    name: "publish-copy-not-instructions",
    ok: Object.values(socials).every((draft) => !hasBannedMeta(`${draft.hook}\n${draft.caption}`)),
    detail: "No meta instruction phrases in publish copy.",
  },
  {
    name: "target-language-only",
    ok: Object.values(socials).every((draft) => !containsHangul(`${draft.hook}\n${draft.caption}\n${draft.visualPrompt}`)),
    detail: "English publish outputs contain no Hangul.",
  },
  {
    name: "trade-document-pack",
    ok: tradeDocs().length >= 5,
    detail: `${tradeDocs().length} trade documents`,
  },
  {
    name: "export-operation-board",
    ok: operations().length >= 7,
    detail: `${operations().length} operation steps`,
  },
];

const failed = checks.filter((check) => !check.ok);

console.log("KExport virtual new-company simulation");
console.log(`Company: ${scenario.company}`);
console.log(`Product: ${scenario.product}`);
console.log(`Market: ${scenario.market} / ${scenario.language}`);
console.log("");
checks.forEach((check) => {
  console.log(`${check.ok ? "PASS" : "FAIL"} ${check.name} - ${check.detail}`);
});
console.log("");
console.log("Sample Facebook hook:", socials.Facebook.hook);
console.log("Sample Instagram hook:", socials.Instagram.hook);
console.log("Sample LinkedIn hook:", socials.LinkedIn.hook);

if (failed.length) {
  process.exitCode = 1;
}
