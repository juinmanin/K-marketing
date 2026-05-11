interface PromptInput {
  productData: unknown[];
  country: string;
  category: string;
  koreanDraft?: string;
  rules: {
    requiredSections: string[];
    prohibitedTerms: string[];
    toneGuide: string;
    legalNotices: string[];
  };
}

/**
 * 국가/카테고리/규칙 기반으로 LLM 프롬프트를 구성합니다.
 */
export function buildPrompt(input: PromptInput): string {
  const { productData, country, category, koreanDraft, rules } = input;

  const dataSection = JSON.stringify(productData, null, 2);

  return `
You are an expert e-commerce product detail page creator specializing in Korean export products.

## Task
Create a professional, conversion-optimized product detail page in HTML for the ${country} market.

## Expert-Agent Process
Before writing the HTML, reason internally through these roles:
- Orchestrator: define the workflow order and resolve conflicts between source data, market rules, design, and publishing needs.
- Market strategist: localize the value proposition for the target country and buyer segment.
- Marketing copywriter: create persuasive but compliant headlines, benefits, proof points, and CTA.
- Design director: structure the page for clear hierarchy, mobile readability, and reusable social assets.
- Compliance reviewer: remove unsupported claims and adapt wording to local rules.
- Quality lead: check localization quality, claim safety, visual readiness, and publish readiness.
- Publishing producer: make the output reusable for detail pages, social posts, and export documents.

## Product Data
${dataSection}

${koreanDraft ? `## Korean Working Draft
The following Korean draft is the source of truth for product benefits, advertising intent, and image-editing notes. Rewrite it for the target market instead of translating literally.

${koreanDraft}` : ""}

## Category
${category}

## Required Sections
${rules.requiredSections.map((s) => `- ${s}`).join("\n")}

## Tone & Style
${rules.toneGuide}

## Legal Requirements
${rules.legalNotices.map((n) => `- ${n}`).join("\n")}

## Prohibited Terms
Do NOT use: ${rules.prohibitedTerms.join(", ")}

## Output Requirements
- Responsive HTML with inline CSS
- Mobile-first design
- Include hero section, product specs, benefits, trust badges
- Use professional typography and color scheme
- All text in the target market's primary language
- Base final copy on the Korean working draft when provided
- Preserve product benefits from the Korean draft, but adapt expressions to local culture and compliance expectations
- Include SEO meta tags
- Do not expose the internal expert-agent reasoning or role names in the final customer-facing HTML
- If source text is Korean, rewrite it in the target market language instead of copying it

Return ONLY the HTML content, no markdown fences.
`.trim();
}
