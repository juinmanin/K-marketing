import type { LinkExtract, ProjectInputState } from "./project-workspace";
import type { SocialDraft } from "./project-results";

export type QualityGateSeverity = "block" | "warn";

export interface QualityGateIssue {
  code: string;
  severity: QualityGateSeverity;
  message: string;
  detail?: string;
}

const HANGUL_PATTERN = /[\u3131-\u318e\uac00-\ud7a3]/;
const META_EXPLANATION_PATTERN =
  /Localized Market Strategy|Content language|Promotional tone|Currency:|what content will|strategy notes|engagement objective|the post should|should be|instructions?|prompt text|참여 유도|포스팅의 내용을 설명|메인 카피:|서브 카피:|이미지 지시문|이미지 생성\/편집용 프롬프트/i;

export const PLATFORM_SIGNAL_PATTERNS: Record<string, RegExp> = {
  Facebook:
    /\b(comment|question|inquiry|messenger|community|komen|pertanyaan|bình luận|câu hỏi)\b|コメント|質問|問い合わせ|คอมเมนต์|คำถาม|\?/i,
  Instagram:
    /\b(save|share|carousel|slide|4:5|simpan|kongsi|lưu|chia sẻ)\b|保存|シェア|カルーセル|สไลด์|บันทึก|แชร์/i,
  Threads:
    /\b(reply|conversation|thought|ask|balas|perbualan|trả lời|câu chuyện)\b|返信|会話|รีพลาย|ตอบกลับ|บทสนทนา/i,
  X:
    /\b(repost|compact|brief|one clear reason|ringkas|siar semula|đăng lại|ngắn gọn)\b|リポスト|短く|รีโพสต์|สั้น/i,
  "YouTube Shorts":
    /\b(0-3s|0-3 seconds|step|shorts|watch|storyboard|retention|langkah|bước)\b|0〜3秒|ステップ|見る|วินาที|ขั้นตอน|ดู/i,
  LinkedIn:
    /\b(buyer|distribution|retail|partnership|moq|documentation|lead-time|pembeli|pengedaran|runcit|kerjasama|nhà phân phối|đối tác|bán lẻ)\b|バイヤー|流通|小売|パートナー|ผู้ซื้อ|การจัดจำหน่าย|ค้าปลีก|พาร์ทเนอร์/i,
  TikTok:
    /\b(0-3s|0-3 seconds|pov|creator|trend|fast cuts|comments|pencipta|tren|xu hướng|nhà sáng tạo)\b|0〜3秒|トレンド|クリエイター|กระแส|ครีเอเตอร์|คอมเมนต์/i,
};

function shouldCheckPlatformSignals(targetLanguage: string) {
  return /english|en\b|united states|us\b|japanese|日本|ja\b|jp\b|malay|bahasa melayu|ms\b|my\b|vietnam|tiếng việt|vi\b|vn\b|thai|ไทย|th\b/i.test(
    targetLanguage
  );
}

function textOnlyFromHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function imageSourcesFromHtml(html: string) {
  return Array.from(html.matchAll(/<img\b[^>]*>/gi)).map((match) => {
    const tag = match[0];
    const src = tag.match(/\bsrc=(["'])(.*?)\1/i)?.[2]?.trim() || "";
    const alt = tag.match(/\balt=(["'])(.*?)\1/i)?.[2]?.trim() || "";
    const omitted = /data-kexport-image-omitted=["']true["']/i.test(tag);
    return { tag, src, alt, omitted };
  });
}

function normalizedRole(extract: LinkExtract, input: ProjectInputState, index: number) {
  return (
    input.links.find((link) => link.url === extract.url)?.role ||
    input.links[index]?.role ||
    extract.role ||
    "product"
  );
}

function competitorReferences(input: ProjectInputState, extracts: LinkExtract[]) {
  const competitorLinks = input.links.filter((link) => link.role === "competitor");
  const competitorExtracts = extracts.filter(
    (extract, index) => normalizedRole(extract, input, index) === "competitor"
  );
  return {
    hosts: Array.from(
      new Set(
        [...competitorLinks.map((link) => link.host), ...competitorExtracts.map((item) => item.host)]
          .map((host) => host.trim().toLowerCase())
          .filter(Boolean)
      )
    ),
    images: Array.from(
      new Set(
        competitorExtracts
          .flatMap((item) => item.images)
          .map((src) => src.trim())
          .filter(Boolean)
      )
    ),
  };
}

function usesCompetitorImage(src: string, input: ProjectInputState, extracts: LinkExtract[]) {
  if (!src || src.startsWith("data:") || src.startsWith("kexport-editor-asset:")) return false;
  const lowerSrc = src.toLowerCase();
  const refs = competitorReferences(input, extracts);
  return (
    refs.images.some((image) => image && (src === image || lowerSrc.includes(image.toLowerCase()))) ||
    refs.hosts.some((host) => host && lowerSrc.includes(host))
  );
}

function blocking(issue: Omit<QualityGateIssue, "severity">): QualityGateIssue {
  return { ...issue, severity: "block" };
}

function warning(issue: Omit<QualityGateIssue, "severity">): QualityGateIssue {
  return { ...issue, severity: "warn" };
}

export function hasBlockingQualityIssues(issues: QualityGateIssue[]) {
  return issues.some((issue) => issue.severity === "block");
}

export function formatQualityGateIssues(issues: QualityGateIssue[]) {
  const blocking = issues.filter((issue) => issue.severity === "block");
  const warnings = issues.filter((issue) => issue.severity === "warn");
  const lines = [
    ...blocking.map((issue) => `차단: ${issue.message}${issue.detail ? ` (${issue.detail})` : ""}`),
    ...warnings.map((issue) => `확인: ${issue.message}${issue.detail ? ` (${issue.detail})` : ""}`),
  ];
  return lines.join("\n");
}

export function validateDetailQualityGate({
  html,
  locale,
  input,
  extracts,
}: {
  html: string;
  locale: string;
  input: ProjectInputState;
  extracts: LinkExtract[];
}) {
  const issues: QualityGateIssue[] = [];
  const visibleText = textOnlyFromHtml(html);
  const images = imageSourcesFromHtml(html);

  if (locale !== "ko-KR" && HANGUL_PATTERN.test(visibleText)) {
    issues.push(
      blocking({
        code: "detail-hangul-leak",
        message: "최종 상세페이지에 한글이 남아 있습니다.",
        detail: "최종 현지화본은 대상 국가 언어만 저장할 수 있습니다.",
      })
    );
  }

  if (META_EXPLANATION_PATTERN.test(visibleText)) {
    issues.push(
      blocking({
        code: "detail-meta-explanation",
        message: "상세페이지에 설명문/전략 메모가 섞여 있습니다.",
        detail: "실제 광고 카피와 제품 설명만 남겨야 합니다.",
      })
    );
  }

  const brokenImages = images.filter((image) => !image.src || image.omitted);
  if (brokenImages.length > 0) {
    issues.push(
      blocking({
        code: "detail-broken-image",
        message: "깨진 이미지 또는 저장 생략 이미지가 있습니다.",
        detail: `${brokenImages.length}개`,
      })
    );
  }

  const competitorImages = images.filter((image) =>
    usesCompetitorImage(image.src, input, extracts)
  );
  if (competitorImages.length > 0) {
    issues.push(
      blocking({
        code: "detail-competitor-image",
        message: "경쟁사 이미지가 최종 상세페이지에 포함되어 있습니다.",
        detail: `${competitorImages.length}개`,
      })
    );
  }

  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const h2Count = (html.match(/<h2\b/gi) || []).length;
  if (h1Count < 1 || h2Count < 1) {
    issues.push(
      warning({
        code: "detail-heading-structure",
        message: "H1/H2 구조가 약합니다.",
        detail: `H1 ${h1Count}개, H2 ${h2Count}개`,
      })
    );
  }

  return issues;
}

export function validateSocialQualityGate({
  platform,
  draft,
  targetLanguage,
  input,
  extracts,
}: {
  platform: string;
  draft: SocialDraft;
  targetLanguage: string;
  input: ProjectInputState;
  extracts: LinkExtract[];
}) {
  const issues: QualityGateIssue[] = [];
  const publishText = [
    draft.hook,
    draft.caption,
    draft.hashtags,
    draft.visualPrompt,
    draft.schedule,
  ].join("\n");
  const expectsKorean = /korean|한국|ko\b/i.test(targetLanguage);

  if (!expectsKorean && HANGUL_PATTERN.test(publishText)) {
    issues.push(
      blocking({
        code: "social-hangul-leak",
        message: `${platform} 저장본에 한글이 남아 있습니다.`,
        detail: "보기/저장 상태는 대상 국가 언어만 허용합니다.",
      })
    );
  }

  if (META_EXPLANATION_PATTERN.test(publishText)) {
    issues.push(
      blocking({
        code: "social-meta-explanation",
        message: `${platform} 저장본에 설명문/작성 지시가 섞여 있습니다.`,
        detail: "실제 게시될 문장만 저장할 수 있습니다.",
      })
    );
  }

  if (/competitor|경쟁사|reference only|analysis only/i.test(draft.visualPrompt)) {
    issues.push(
      blocking({
        code: "social-competitor-reference",
        message: `${platform} 이미지 프롬프트가 경쟁사 자료 사용처럼 읽힙니다.`,
        detail: "경쟁사는 분석 참고만 가능하고 최종 이미지 지시문에는 넣지 않습니다.",
      })
    );
  }

  if (
    competitorReferences(input, extracts).hosts.some((host) =>
      publishText.toLowerCase().includes(host)
    )
  ) {
    issues.push(
      blocking({
        code: "social-competitor-host",
        message: `${platform} 게시물에 경쟁사 도메인이 노출됩니다.`,
      })
    );
  }

  if (!draft.hook.trim() || !draft.caption.trim() || !draft.visualPrompt.trim()) {
    issues.push(
      blocking({
        code: "social-required-fields",
        message: `${platform} 저장본에 필수 항목이 비어 있습니다.`,
        detail: "후킹 문구, 본문/캡션, 이미지/영상 프롬프트가 필요합니다.",
      })
    );
  }

  if (shouldCheckPlatformSignals(targetLanguage)) {
    const platformSignal = PLATFORM_SIGNAL_PATTERNS[platform];
    if (platformSignal && !platformSignal.test(publishText)) {
      issues.push(
        blocking({
          code: "social-platform-neutral",
          message: `${platform} 저장본이 플랫폼 특성을 충분히 반영하지 못했습니다.`,
          detail: "각 SNS별 훅, 본문 구조, 이미지 프롬프트가 서로 달라야 저장할 수 있습니다.",
        })
      );
    }
  }

  return issues;
}
