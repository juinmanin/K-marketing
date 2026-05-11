export type ShortformLanguage =
  | "ko"
  | "en"
  | "ja"
  | "ms"
  | "vi"
  | "id"
  | "zh"
  | "th"
  | "de"
  | "ar";

export type ShortformSceneInput = {
  platform: string;
  countryCode: string;
  targetCountry: string;
  targetLanguage: string;
  language: ShortformLanguage;
  productName: string;
  category: string;
  benefit: string;
  supportPoints?: string[];
  cta?: string;
  recipeIntent?: string;
  recipeTone?: string;
  sourceImageHint?: string;
  durationSeconds?: number;
};

export type ShortformScene = {
  title: string;
  coreIntent: string;
  imagePrompt: string;
  veo3: string;
  narration: string;
  lyria3?: string;
};

export type ShortformScenePackage = {
  structureId: number;
  structureTitle: string;
  sceneCount: number;
  durationSeconds: number;
  scenes: ShortformScene[];
  formatted: string;
};

export type ParsedShortformScene = {
  index: number;
  title: string;
  coreIntent: string;
  imagePrompt: string;
  veo3: string;
  narration: string;
  lyria3?: string;
};

type StructureFamily =
  | "sales"
  | "viral"
  | "education"
  | "story"
  | "hook"
  | "brand";

type ShortformStructure = {
  id: number;
  title: string;
  family: StructureFamily;
  flow: string[];
};

const NO_TEXT_VISUAL_RULE =
  "vertical portrait composition, no text, no letters, no words, no captions, no typography, no logo, no watermark";

const SHORTFORM_VIDEO_PLATFORMS = new Set([
  "TikTok",
  "YouTube Shorts",
  "Instagram Reels",
]);

const STRUCTURES: ShortformStructure[] = [
  { id: 1, title: "Problem - Empathy - Solution - Benefit - CTA", family: "sales", flow: ["Problem hook", "Shared frustration", "Solution reveal", "Benefit proof", "CTA"] },
  { id: 2, title: "Before - After", family: "sales", flow: ["Before state", "Repeated friction", "Solution appears", "Change process", "After state", "CTA"] },
  { id: 3, title: "Old Way vs New Way", family: "sales", flow: ["Old habit", "Hidden cost", "New product path", "Clear difference", "CTA"] },
  { id: 4, title: "Common Mistake - Fix", family: "sales", flow: ["Mistake hook", "Why it happens", "Fix with product", "Better result", "CTA"] },
  { id: 5, title: "Testimonial Proof", family: "sales", flow: ["Customer pain", "Real-use moment", "Reaction", "Reason to trust", "CTA"] },
  { id: 6, title: "Review Summary", family: "sales", flow: ["Review hook", "Top praise", "Use detail", "Who it fits", "CTA"] },
  { id: 7, title: "Top 3 Benefits", family: "sales", flow: ["Number hook", "Benefit one", "Benefit two", "Benefit three", "CTA"] },
  { id: 8, title: "Value for Price", family: "sales", flow: ["Price context", "What you get", "Daily value", "Decision cue", "CTA"] },
  { id: 9, title: "Limited Urgency", family: "sales", flow: ["Urgency hook", "Why now", "Best-use scene", "Loss avoidance", "CTA"] },
  { id: 10, title: "Pre-purchase Q&A", family: "sales", flow: ["Buyer question", "Answer one", "Answer two", "Proof cue", "CTA"] },
  { id: 11, title: "Unboxing - First Impression", family: "sales", flow: ["Package reveal", "First touch", "Texture or detail", "First-use reaction", "CTA"] },
  { id: 12, title: "Use Simulation", family: "sales", flow: ["Use context", "Step one", "Step two", "Visible payoff", "CTA"] },
  { id: 13, title: "Who Should Buy This", family: "sales", flow: ["Target callout", "Daily situation", "Product fit", "Expected change", "CTA"] },
  { id: 14, title: "Pre-purchase Checklist", family: "sales", flow: ["Checklist hook", "Check one", "Check two", "Check three", "CTA"] },
  { id: 15, title: "Feature Highlight", family: "sales", flow: ["Feature hook", "Close-up detail", "Use proof", "Benefit translation", "CTA"] },
  { id: 16, title: "Is It Just Me", family: "viral", flow: ["Relatable question", "Tiny frustration", "Recognition moment", "Product bridge", "Comment cue"] },
  { id: 17, title: "Real-life Accuracy", family: "viral", flow: ["Everyday scene", "Accurate detail", "Shared reaction", "Soft solution", "Comment cue"] },
  { id: 18, title: "Exaggerated Relatability", family: "viral", flow: ["Overstated pain", "Comedic escalation", "Reality check", "Product relief", "Reaction cue"] },
  { id: 19, title: "Situational Skit", family: "viral", flow: ["Character setup", "Conflict line", "Product turn", "Punchline", "Comment cue"] },
  { id: 20, title: "Inner Voice", family: "viral", flow: ["Quiet thought", "Daily hesitation", "Product answer", "Small relief", "Comment cue"] },
  { id: 21, title: "Types of People", family: "viral", flow: ["Type one", "Type two", "Type three", "Best-fit type", "Comment cue"] },
  { id: 22, title: "Specific Group Empathy", family: "viral", flow: ["Audience callout", "Their routine", "Their pain", "Product fit", "Comment cue"] },
  { id: 23, title: "Debate List", family: "viral", flow: ["Debate hook", "Point one", "Point two", "Viewer decision", "Comment cue"] },
  { id: 24, title: "Comment Driver", family: "viral", flow: ["Question hook", "Option one", "Option two", "Personal pick", "Comment cue"] },
  { id: 25, title: "Meme Adaptation", family: "viral", flow: ["Meme setup", "Unexpected product link", "Fast reaction", "Repeatable moment", "Share cue"] },
  { id: 26, title: "Three Useful Tips", family: "education", flow: ["Tip promise", "Tip one", "Tip two", "Tip three", "Save cue"] },
  { id: 27, title: "Myth Busting", family: "education", flow: ["Myth hook", "Why it is wrong", "Better rule", "Product example", "Save cue"] },
  { id: 28, title: "Step-by-step Guide", family: "education", flow: ["Guide promise", "Step one", "Step two", "Step three", "CTA"] },
  { id: 29, title: "Beginner Advice", family: "education", flow: ["Beginner pain", "First rule", "Simple product fit", "What to avoid", "CTA"] },
  { id: 30, title: "Expert Advice", family: "education", flow: ["Expert hook", "Selection standard", "Proof detail", "Recommendation", "CTA"] },
  { id: 31, title: "Checklist", family: "education", flow: ["Checklist promise", "Check one", "Check two", "Check three", "Save cue"] },
  { id: 32, title: "Comparison Analysis", family: "education", flow: ["Comparison hook", "Option A", "Option B", "Decision rule", "CTA"] },
  { id: 33, title: "Experiment or Verification", family: "education", flow: ["Test setup", "Before cue", "Use moment", "Result cue", "CTA"] },
  { id: 34, title: "Data-backed", family: "education", flow: ["Data hook", "Key signal", "What it means", "Product proof", "CTA"] },
  { id: 35, title: "Misunderstanding vs Truth", family: "education", flow: ["Misunderstanding", "Truth reveal", "Real example", "Product fit", "Save cue"] },
  { id: 36, title: "Problem - Conflict - Resolution", family: "story", flow: ["Problem", "Conflict", "Pressure point", "Resolution", "CTA"] },
  { id: 37, title: "Failure - Learning - Change", family: "story", flow: ["Failed attempt", "Lesson", "New choice", "Changed result", "CTA"] },
  { id: 38, title: "Daily Vlog", family: "story", flow: ["Morning setup", "Routine moment", "Product use", "Small change", "Evening recap"] },
  { id: 39, title: "Customer Journey", family: "story", flow: ["Discovery", "Doubt", "First use", "Confidence", "CTA"] },
  { id: 40, title: "Twist Ending", family: "story", flow: ["Expected setup", "Misleading cue", "Product reveal", "Twist result", "Reaction cue"] },
  { id: 41, title: "Behind the Brand", family: "story", flow: ["Origin cue", "Making detail", "Quality moment", "Human reason", "CTA"] },
  { id: 42, title: "Growth Narrative", family: "story", flow: ["Starting point", "Challenge", "Practice", "Progress", "CTA"] },
  { id: 43, title: "Mini Documentary", family: "story", flow: ["Context", "Human subject", "Process", "Proof", "Closing message"] },
  { id: 44, title: "Making Behind-the-scenes", family: "story", flow: ["Workshop view", "Material detail", "Hands at work", "Final product", "CTA"] },
  { id: 45, title: "Before Story - After Story", family: "story", flow: ["Old story", "Friction", "Turning point", "New story", "CTA"] },
  { id: 46, title: "Shocking Start", family: "hook", flow: ["Shock hook", "Why it matters", "Product clue", "Proof detail", "CTA"] },
  { id: 47, title: "Do Not Do This", family: "hook", flow: ["Warning", "Common behavior", "Risk", "Better choice", "CTA"] },
  { id: 48, title: "Secret Reveal", family: "hook", flow: ["Secret hook", "Hidden detail", "How it works", "Visible payoff", "CTA"] },
  { id: 49, title: "Question Opener", family: "hook", flow: ["Direct question", "Reason to care", "Product answer", "Proof cue", "CTA"] },
  { id: 50, title: "Number Hook", family: "hook", flow: ["Number promise", "Point one", "Point two", "Point three", "CTA"] },
  { id: 51, title: "Curiosity Gap", family: "hook", flow: ["Curiosity hook", "Unexpected clue", "Reveal", "Benefit", "CTA"] },
  { id: 52, title: "Loss Avoidance", family: "hook", flow: ["What you may lose", "Common mistake", "Safer choice", "Product proof", "CTA"] },
  { id: 53, title: "Fast Conclusion", family: "hook", flow: ["Conclusion first", "Why it works", "Proof cue", "Use moment", "CTA"] },
  { id: 54, title: "Debate Trigger", family: "hook", flow: ["Hot take", "Side A", "Side B", "Product angle", "Comment cue"] },
  { id: 55, title: "Direct Target Callout", family: "hook", flow: ["Audience callout", "Their need", "Product fit", "Result", "CTA"] },
  { id: 56, title: "Brand Philosophy", family: "brand", flow: ["Belief", "Product expression", "Customer meaning", "Trust cue", "CTA"] },
  { id: 57, title: "Founder Message", family: "brand", flow: ["Founder context", "Why it exists", "Product promise", "Human close", "CTA"] },
  { id: 58, title: "Team Culture", family: "brand", flow: ["Team scene", "Work principle", "Making detail", "Brand promise", "CTA"] },
  { id: 59, title: "Employee Day in the Life", family: "brand", flow: ["Start of day", "Work moment", "Team interaction", "Pride point", "CTA"] },
  { id: 60, title: "Customer Transformation Case", family: "brand", flow: ["Customer before", "Decision moment", "Use journey", "After change", "CTA"] },
];

const PURPOSE_CANDIDATES = {
  monetization: [1, 2, 3, 5, 7, 8, 9, 10, 12, 13, 15],
  awareness: [25, 46, 48, 50, 52, 53, 54, 55],
  empathy: [16, 17, 19, 20, 21, 22, 23, 24],
  education: [26, 27, 28, 29, 30, 31, 32, 33, 35],
  branding: [41, 42, 43, 44, 45, 56, 57, 60],
  recruiting: [43, 57, 58, 59],
} as const;

const TONE_CANDIDATES = {
  surprise: [46, 48, 51, 54],
  empathy: [16, 17, 20, 22, 23],
  trust: [30, 32, 33, 34, 35, 60],
  fun: [18, 19, 21, 24, 25, 40],
  moving: [37, 42, 43, 45, 60],
  loss: [47, 51, 52],
} as const;

const PRODUCT_CANDIDATES = {
  immediate: [2, 11, 12],
  complex: [28, 29, 31, 32],
  price: [8],
  review: [5, 6, 39, 60],
  visual: [2, 13, 33, 45],
  highConsideration: [10, 15, 30, 32, 34],
  lowConsideration: [1, 7, 12, 13, 52],
} as const;

const PLATFORM_CANDIDATES = {
  TikTok: [16, 18, 19, 25, 40, 46, 52, 54],
  "Instagram Reels": [13, 17, 21, 38, 41, 45, 56, 58, 60],
  "YouTube Shorts": [26, 27, 28, 31, 32, 35, 46, 53, 55],
} as const;

const COUNTRY_PROFILES: Record<
  string,
  {
    name: string;
    visualSetting: string;
    casting: string;
    cameraMood: string;
    pacing: string;
    culturalGuardrail: string;
  }
> = {
  US: {
    name: "United States",
    visualSetting: "a bright contemporary home, bathroom counter, kitchen island, or clean retail shelf",
    casting: "diverse adult creator casting with natural, practical gestures",
    cameraMood: "direct benefit-first pacing with clear product proof",
    pacing: "fast hook, quick proof, confident CTA",
    culturalGuardrail: "avoid unsupported medical claims and keep the message practical",
  },
  JP: {
    name: "Japan",
    visualSetting: "a compact refined apartment, clean vanity, organized kitchen, or quiet lifestyle store",
    casting: "polished adult creator casting with subtle gestures and careful product handling",
    cameraMood: "calm trust, refined details, gentle proof",
    pacing: "precise hook, clean sequence, soft CTA",
    culturalGuardrail: "avoid exaggeration and keep claims understated",
  },
  VN: {
    name: "Vietnam",
    visualSetting: "a warm urban apartment, bright cafe table, family kitchen, or modern local shop",
    casting: "friendly adult creator casting with practical daily-use gestures",
    cameraMood: "energetic but trustworthy everyday realism",
    pacing: "quick hook, lively use moment, clear save or comment cue",
    culturalGuardrail: "keep benefits tangible and easy to verify",
  },
  TH: {
    name: "Thailand",
    visualSetting: "a warm modern home, beauty counter, kitchen table, or bright neighborhood retail scene",
    casting: "friendly adult creator casting with expressive but natural reactions",
    cameraMood: "warm lifestyle mood with quick social energy",
    pacing: "relatable hook, sensory close-up, friendly CTA",
    culturalGuardrail: "keep tone respectful and avoid overclaiming",
  },
  ID: {
    name: "Indonesia",
    visualSetting: "a comfortable modest home, family kitchen, clean bathroom counter, or local retail shelf",
    casting: "approachable adult creator casting with modest styling and practical gestures",
    cameraMood: "warm, useful, community-friendly product storytelling",
    pacing: "recognizable problem, simple proof, comment cue",
    culturalGuardrail: "avoid insensitive styling and keep visuals modest",
  },
  MY: {
    name: "Malaysia",
    visualSetting: "a clean multicultural home, pantry, bathroom counter, cafe table, or premium retail shelf",
    casting: "multicultural adult creator casting with practical daily-use gestures",
    cameraMood: "clear, friendly, premium but approachable",
    pacing: "fast recognition, close-up proof, helpful CTA",
    culturalGuardrail: "avoid sensitive religious or health claims",
  },
  SG: {
    name: "Singapore",
    visualSetting: "a compact modern apartment, office pantry, clean retail shelf, or polished urban lifestyle scene",
    casting: "professional adult creator casting with efficient, confident gestures",
    cameraMood: "clean premium convenience and practical value",
    pacing: "crisp hook, efficient demo, direct CTA",
    culturalGuardrail: "keep claims concise and evidence-led",
  },
  CN: {
    name: "China",
    visualSetting: "a polished urban apartment, premium retail counter, organized kitchen, or lifestyle studio",
    casting: "confident adult creator casting with product-first gestures",
    cameraMood: "premium visual proof with clear product desirability",
    pacing: "strong hook, close-up texture, value cue",
    culturalGuardrail: "avoid regulatory or health overclaims",
  },
  DE: {
    name: "Germany",
    visualSetting: "a clean modern home, minimalist kitchen, bathroom shelf, or evidence-led retail display",
    casting: "practical adult creator casting with measured, credible gestures",
    cameraMood: "calm proof, quality detail, rational confidence",
    pacing: "clear problem, feature proof, restrained CTA",
    culturalGuardrail: "avoid hype and support every benefit visually",
  },
  AE: {
    name: "United Arab Emirates",
    visualSetting: "a premium modest home, elegant vanity, family dining space, or upscale retail counter",
    casting: "modestly styled adult creator casting with refined product handling",
    cameraMood: "premium, respectful, polished lifestyle trust",
    pacing: "elegant hook, close-up luxury detail, discreet CTA",
    culturalGuardrail: "keep wardrobe, gestures, and claims culturally respectful",
  },
};

export function isShortformVideoPlatform(platform: string) {
  return SHORTFORM_VIDEO_PLATFORMS.has(platform);
}

export function parseShortformScenePackage(value: string): ParsedShortformScene[] {
  const blocks = value
    .split(/\n(?=Scene\s+\d+\s+\|)/g)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks
    .map<ParsedShortformScene | null>((block) => {
      const header = block.match(/^Scene\s+(\d+)\s+\|\s*(.+)$/m);
      if (!header) return null;
      const lyria3 = pickSection(block, "Lyria 3") || undefined;

      return {
        index: Number(header[1]),
        title: header[2].trim(),
        coreIntent: pickSection(block, "Core intent", "Image Prompt"),
        imagePrompt: pickSection(block, "Image Prompt", "Veo3"),
        veo3: pickSection(block, "Veo3", "Narration"),
        narration: pickSection(block, "Narration", "Lyria 3"),
        lyria3,
      };
    })
    .filter((scene): scene is ParsedShortformScene => Boolean(scene));
}

export function buildShortformScenePackage(input: ShortformSceneInput): ShortformScenePackage {
  const durationSeconds = input.durationSeconds || defaultDuration(input.platform);
  const sceneCount = Math.max(3, Math.ceil(durationSeconds / 8) + 1);
  const structure = chooseStructure(input);
  const beats = fitFlowToSceneCount(structure.flow, sceneCount);
  const profile = countryProfile(input.countryCode);
  const scenes = beats.map((beat, index) =>
    buildScene({
      input,
      beat,
      index,
      sceneCount,
      structure,
      profile,
    })
  );
  const formatted = formatShortformScenePackage(scenes);

  return {
    structureId: structure.id,
    structureTitle: structure.title,
    sceneCount,
    durationSeconds,
    scenes,
    formatted,
  };
}

function defaultDuration(platform: string) {
  if (platform === "YouTube Shorts") return 60;
  return 30;
}

function chooseStructure(input: ShortformSceneInput) {
  const purpose = purposeFromIntent(input.recipeIntent || "", input.platform);
  const tone = toneFromRecipe(input.recipeTone || "", input.recipeIntent || "");
  const traits = productTraits(input);
  const platformCandidates =
    PLATFORM_CANDIDATES[input.platform as keyof typeof PLATFORM_CANDIDATES] || [];

  return STRUCTURES.map((structure) => {
    let score = 0;
    if (containsId(PURPOSE_CANDIDATES[purpose], structure.id)) score += 6;
    if (containsId(TONE_CANDIDATES[tone], structure.id)) score += 4;
    if (containsId(platformCandidates, structure.id)) score += 5;
    traits.forEach((trait) => {
      if (containsId(PRODUCT_CANDIDATES[trait], structure.id)) score += 3;
    });
    if (input.platform === "TikTok" && structure.family === "viral") score += 1;
    if (input.platform === "YouTube Shorts" && structure.family === "education") score += 1;
    return { structure, score };
  }).sort((a, b) => b.score - a.score || a.structure.id - b.structure.id)[0].structure;
}

function containsId(values: readonly number[], id: number) {
  return values.includes(id);
}

function purposeFromIntent(intent: string, platform: string): keyof typeof PURPOSE_CANDIDATES {
  if (intent === "buyer") return "monetization";
  if (intent === "boast") return "branding";
  if (intent === "empathy" || intent === "comment") return "empathy";
  if (intent === "share" || intent === "trend") {
    return platform === "YouTube Shorts" ? "education" : "awareness";
  }
  return platform === "YouTube Shorts" ? "education" : "monetization";
}

function toneFromRecipe(tone: string, intent: string): keyof typeof TONE_CANDIDATES {
  if (tone === "empathy") return "empathy";
  if (tone === "professional" || tone === "proud") return "trust";
  if (tone === "emotional") return "moving";
  if (tone === "trend" || intent === "trend") return "fun";
  return "trust";
}

function productTraits(input: ShortformSceneInput): Array<keyof typeof PRODUCT_CANDIDATES> {
  const text = [
    input.productName,
    input.category,
    input.benefit,
    ...(input.supportPoints || []),
  ]
    .join(" ")
    .toLowerCase();
  const traits = new Set<keyof typeof PRODUCT_CANDIDATES>();

  if (/instant|quick|fast|immediate|first impression|right away|routine/.test(text)) traits.add("immediate");
  if (/technical|b2b|export|certification|moq|spec|ingredient|formula|complex/.test(text)) traits.add("complex");
  if (/price|value|affordable|cost|deal/.test(text)) traits.add("price");
  if (/review|testimonial|customer|rating|proof/.test(text)) traits.add("review");
  if (/beauty|skin|clean|before|after|visual|texture|color|shine|food|taste/.test(text)) traits.add("visual");
  if (/premium|buyer|distribution|professional|certification|high|partner/.test(text)) traits.add("highConsideration");
  if (/daily|snack|simple|easy|low|everyday/.test(text)) traits.add("lowConsideration");

  if (traits.size === 0) traits.add("visual");
  return Array.from(traits);
}

function fitFlowToSceneCount(flow: string[], sceneCount: number) {
  if (flow.length === sceneCount) return flow;
  if (flow.length > sceneCount) {
    if (sceneCount <= 2) return flow.slice(0, sceneCount);
    return [
      flow[0],
      ...flow.slice(1, -1).slice(0, sceneCount - 2),
      flow[flow.length - 1],
    ];
  }

  const detailBeats = [
    "Local context detail",
    "Human reaction close-up",
    "Product texture proof",
    "Micro transformation",
    "Trust signal",
    "Retention pause",
    "Second proof angle",
    "Social response cue",
  ];
  const expanded = [...flow];
  let index = 0;

  while (expanded.length < sceneCount) {
    const insertAt = Math.max(1, expanded.length - 1);
    expanded.splice(insertAt, 0, detailBeats[index % detailBeats.length]);
    index += 1;
  }

  return expanded;
}

function countryProfile(countryCode: string) {
  return COUNTRY_PROFILES[countryCode] || {
    name: "target market",
    visualSetting: "a clean local home, lifestyle table, product-use corner, or modern retail shelf",
    casting: "local adult creator casting with natural gestures",
    cameraMood: "cinematic, photorealistic, culturally localized product storytelling",
    pacing: "clear hook, product proof, CTA",
    culturalGuardrail: "respect local norms and avoid unsupported claims",
  };
}

function buildScene({
  input,
  beat,
  index,
  sceneCount,
  structure,
  profile,
}: {
  input: ShortformSceneInput;
  beat: string;
  index: number;
  sceneCount: number;
  structure: ShortformStructure;
  profile: ReturnType<typeof countryProfile>;
}): ShortformScene {
  const title = sceneTitle(beat, index);
  const product = cleanInline(input.productName || "the product");
  const category = cleanInline(input.category || "product routine");
  const benefit = cleanInline(input.benefit || "a clearer daily product experience");
  const cameraMove = cameraMoveFor(index);
  const sourceHint = input.sourceImageHint ? `Use the source product reference: ${cleanInline(input.sourceImageHint)}; ` : "";
  const isFinal = index === sceneCount - 1;
  const coreIntent = coreIntentFor(beat, product, benefit, isFinal);
  const market = input.targetCountry || profile.name;
  const videoStyle = platformVideoStyle(input.platform);

  const imagePrompt = [
    `Cinematic photorealistic short-form ad scene for ${market}, showing ${product} in ${profile.visualSetting}, ${profile.casting}, scene beat: ${beat}, category context: ${category}, platform style: ${videoStyle}, emotional direction: ${profile.cameraMood}, ${sourceHint}${NO_TEXT_VISUAL_RULE}.`,
  ].join(" ");
  const veo3 = [
    `Animate the same fixed-room scene for ${input.platform} with ${cameraMove}, subtle natural air movement, realistic hand motion, consistent product appearance, shallow depth of field, premium lighting, ${profile.pacing}, and ${videoStyle}.`,
  ].join(" ");
  const narration = localizedNarration({
    language: input.language,
    product,
    benefit,
    cta: input.cta || "Learn more",
    beat,
    isOpening: index === 0,
    isFinal,
  });
  const lyria3 = isFinal
    ? `Instrumental short-form ad score for ${market}: ${structure.title} narrative arc, ${profile.cameraMood}, modern rhythmic pulse, light cinematic tension, warm product reveal, confident ending, no vocals, instrumental only.`
    : undefined;

  return {
    title,
    coreIntent,
    imagePrompt,
    veo3,
    narration,
    lyria3,
  };
}

function platformVideoStyle(platform: string) {
  if (platform === "TikTok") return "creator POV, trend-paced fast cuts, comment energy";
  if (platform === "YouTube Shorts") {
    return "step-by-step YouTube Shorts retention pacing, clear watch-through structure";
  }
  if (platform === "Instagram Reels") return "sensory lifestyle Reels pacing, polished save-and-share mood";
  return "vertical short-form pacing";
}

function sceneTitle(beat: string, index: number) {
  if (index === 0) return `Opening ${beat}`;
  return beat;
}

function coreIntentFor(beat: string, product: string, benefit: string, isFinal: boolean) {
  if (isFinal || /cta|comment|save|share/i.test(beat)) {
    return `Make the viewer understand the next action after seeing ${product}.`;
  }
  if (/problem|before|mistake|warning|loss|friction|pain/i.test(beat)) {
    return `Make the viewer recognize the problem before ${product} appears.`;
  }
  if (/proof|feature|check|data|expert|trust|detail/i.test(beat)) {
    return `Turn ${benefit} into a visible proof point.`;
  }
  if (/solution|product|use|step|reveal/i.test(beat)) {
    return `Show how ${product} naturally enters the scene.`;
  }
  return `Move the story forward while keeping ${benefit} emotionally clear.`;
}

function cameraMoveFor(index: number) {
  const moves = [
    "a slow push-in from chest height",
    "a gentle handheld slide toward the product",
    "a close macro tilt across the product surface",
    "a soft orbit around the user's hands",
    "a stable over-the-shoulder move into the use moment",
    "a slow pull-back that reveals the lifestyle context",
    "a quick but smooth creator-style reframing",
    "a calm locked-off shot with drifting light and air",
  ];
  return moves[index % moves.length];
}

function localizedNarration({
  language,
  product,
  benefit,
  cta,
  beat,
  isOpening,
  isFinal,
}: {
  language: ShortformLanguage;
  product: string;
  benefit: string;
  cta: string;
  beat: string;
  isOpening: boolean;
  isFinal: boolean;
}) {
  const mode = isFinal ? "final" : isOpening ? "open" : "middle";
  const templates: Record<ShortformLanguage, Record<"open" | "middle" | "final", string>> = {
    en: {
      open: `If this daily moment feels harder than it should, ${product} gives the viewer one clear reason to look closer.`,
      middle: `Show ${benefit} through a real use moment, not a claim, so the product feels practical and easy to trust.`,
      final: `End with one simple choice: remember ${product}, check the details, and take the next step when it fits your routine.`,
    },
    ko: {
      open: `이 장면에서는 ${product}가 왜 필요한지 첫 순간에 느껴지게 보여줍니다.`,
      middle: `${benefit}이라는 변화를 설명보다 사용 장면으로 자연스럽게 전달합니다.`,
      final: `마지막은 ${cta}로 정리하고, 시청자가 바로 다음 행동을 떠올리게 만듭니다.`,
    },
    ja: {
      open: `${product}が必要になる日常の小さな違和感を、最初の数秒で伝えます。`,
      middle: `${benefit}を説明しすぎず、実際の使う場面の中で自然に見せます。`,
      final: `最後は${cta}につなげ、次に確認したい理由を静かに残します。`,
    },
    ms: {
      open: `Mulakan dengan detik harian yang dekat, supaya ${product} terasa relevan dengan segera.`,
      middle: `Tunjukkan ${benefit} melalui penggunaan sebenar, bukan janji yang berlebihan.`,
      final: `Akhiri dengan ${cta}, dan beri penonton satu sebab mudah untuk bertindak.`,
    },
    vi: {
      open: `Mở đầu bằng một khoảnh khắc quen thuộc để ${product} trở nên dễ hiểu ngay lập tức.`,
      middle: `Hãy cho thấy ${benefit} qua cách sử dụng thật, thay vì chỉ nói bằng lời.`,
      final: `Kết lại bằng ${cta}, để người xem biết bước tiếp theo là gì.`,
    },
    id: {
      open: `Awali dengan momen harian yang mudah dikenali, lalu buat ${product} terasa relevan.`,
      middle: `Perlihatkan ${benefit} lewat penggunaan nyata, bukan klaim yang berlebihan.`,
      final: `Tutup dengan ${cta}, dan beri penonton alasan sederhana untuk lanjut.`,
    },
    zh: {
      open: `先用一个熟悉的日常瞬间，让观众马上理解为什么会需要${product}。`,
      middle: `把${benefit}放进真实使用场景里呈现，而不是只靠口号说明。`,
      final: `最后用${cta}收束，让观众清楚下一步可以怎么做。`,
    },
    th: {
      open: `เริ่มด้วยช่วงเวลาประจำวันที่คนดูเข้าใจง่าย เพื่อให้ ${product} ดูเกี่ยวข้องทันที`,
      middle: `แสดง ${benefit} ผ่านการใช้งานจริง แทนการพูดเกินจริง`,
      final: `ปิดด้วย ${cta} และทำให้คนดูรู้ว่าควรทำอะไรต่อ`,
    },
    de: {
      open: `Beginnen Sie mit einem vertrauten Alltagsmoment, damit ${product} sofort relevant wirkt.`,
      middle: `Zeigen Sie ${benefit} in einer echten Anwendung, nicht als übertriebene Behauptung.`,
      final: `Schließen Sie mit ${cta} und geben Sie einen klaren nächsten Schritt.`,
    },
    ar: {
      open: `ابدأ بلحظة يومية مألوفة حتى يبدو ${product} مناسباً منذ الثواني الأولى.`,
      middle: `اعرض ${benefit} من خلال استخدام حقيقي، لا من خلال ادعاء مبالغ فيه.`,
      final: `اختم بعبارة ${cta} واجعل الخطوة التالية واضحة للمشاهد.`,
    },
  };

  const line = templates[language]?.[mode] || templates.en[mode];
  return cleanInline(`${line} ${beatHint(beat, language)}`.trim());
}

function beatHint(beat: string, language: ShortformLanguage) {
  if (!/comment|save|share|cta|question/i.test(beat)) return "";
  if (language === "ko") return "반응을 유도하되 과장된 약속은 피합니다.";
  if (language === "ja") return "反応を促しながら、誇張表現は避けます。";
  if (language === "ms") return "Galakkan respons tanpa janji berlebihan.";
  if (language === "vi") return "Khuyến khích phản hồi nhưng tránh hứa hẹn quá mức.";
  if (language === "id") return "Dorong respons tanpa janji berlebihan.";
  if (language === "zh") return "引导互动，但避免夸大承诺。";
  if (language === "th") return "ชวนให้ตอบกลับโดยไม่สัญญาเกินจริง";
  if (language === "de") return "Reaktion anregen, aber Übertreibungen vermeiden.";
  if (language === "ar") return "شجع التفاعل من دون وعود مبالغ فيها.";
  return "Invite response without overpromising.";
}

function formatShortformScenePackage(scenes: ShortformScene[]) {
  return scenes
    .map((scene, index) => {
      const lines = [
        `Scene ${index + 1} | ${scene.title}`,
        `Core intent: ${scene.coreIntent}`,
        "Image Prompt:",
        scene.imagePrompt,
        "Veo3:",
        scene.veo3,
        "Narration:",
        scene.narration,
      ];
      if (scene.lyria3) {
        lines.push("Lyria 3:", scene.lyria3);
      }
      return lines.join("\n");
    })
    .join("\n\n");
}

function cleanInline(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function pickSection(block: string, startLabel: string, endLabel?: string) {
  const start = block.indexOf(`${startLabel}:`);
  if (start < 0) return "";
  const contentStart = start + startLabel.length + 1;
  const end = endLabel ? block.indexOf(`${endLabel}:`, contentStart) : -1;
  return block
    .slice(contentStart, end >= 0 ? end : undefined)
    .trim()
    .replace(/\n{3,}/g, "\n\n");
}
