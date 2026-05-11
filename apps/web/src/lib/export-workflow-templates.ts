import type { KexportSettings } from "./settings";
import type { ProjectInputState } from "./project-workspace";
import type { OperationItem, TradeDocument } from "./project-results";

function clean(value: string | undefined, fallback: string) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text || fallback;
}

function lines(value: string | undefined) {
  return String(value || "")
    .split(/\n|,|ㆍ|·|;/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function firstFilled(...values: Array<string | undefined>) {
  return values.map((value) => String(value || "").trim()).find(Boolean) || "";
}

function marketName(input: ProjectInputState, settings: KexportSettings) {
  return clean(input.brief.targetMarket, settings.projectDefaults.countryName || "target market");
}

function productName(input: ProjectInputState) {
  return clean(input.brief.productName, "Korean export product");
}

function categoryName(input: ProjectInputState, settings: KexportSettings) {
  return clean(
    input.brief.productCategory,
    settings.projectDefaults.subcategories[0] || settings.projectDefaults.categoryName || "export product"
  );
}

function trustValue(value: string, fallback: string) {
  return value.trim() || fallback;
}

export function buildTradeDocumentsForProject(
  input: ProjectInputState,
  settings: KexportSettings
): TradeDocument[] {
  const product = productName(input);
  const market = marketName(input, settings);
  const category = categoryName(input, settings);
  const specs = lines(input.brief.keySpecs);
  const usps = lines(input.brief.usp);
  const trust = input.trust;
  const brand = clean(settings.brandGuide.brandName, settings.profile.company || "KExport partner");
  const cta = clean(settings.brandGuide.defaultCta, "Contact us for export partnership");

  const specText = specs.length ? specs.map((item) => `- ${item}`).join("\n") : "- Key specification to be confirmed";
  const uspText = usps.length ? usps.map((item) => `- ${item}`).join("\n") : "- Main differentiation to be confirmed";

  return [
    {
      title: "Buyer outreach email",
      purpose: `${market} 바이어에게 바로 보낼 수 있는 첫 제안 메일입니다.`,
      body: [
        `Subject: ${product} proposal for ${market} ${category} market`,
        "",
        "Hello,",
        "",
        `We are ${brand}, a Korean export company preparing ${product} for the ${market} market.`,
        `This product is positioned for ${clean(input.brief.targetCustomer, "retail buyers and local consumers")} who need a clear product benefit, reliable supply information, and a practical partnership path.`,
        "",
        "Core product points:",
        specText,
        "",
        "Differentiation:",
        uspText,
        "",
        "Trust and trade information:",
        `- Origin: ${trustValue(trust.origin, "Korea")}`,
        `- Manufacturing country: ${trustValue(trust.manufactureCountry, "Korea")}`,
        `- Certifications: ${trustValue(trust.certifications, "To be shared after confirmation")}`,
        `- Test reports: ${trustValue(trust.testReports, "Available upon request if applicable")}`,
        `- MOQ: ${trustValue(trust.moq, "To be discussed by channel and package")}`,
        `- Lead time: ${trustValue(trust.leadTime, "To be confirmed after order volume")}`,
        "",
        "If this category is relevant to your sourcing plan, we would be happy to share product images, samples, quotation, and detailed specifications.",
        "",
        cta,
        "",
        "Best regards,",
      ].join("\n"),
      checklist: ["제품명", "대상국", "핵심 스펙", "USP", "인증/시험자료", "MOQ/납기", "담당자 연락처"],
    },
    {
      title: "Quotation and PI preparation",
      purpose: "견적, PI, 가격 협상 전에 필요한 거래 조건을 한 장에 정리합니다.",
      body: [
        "Quotation Summary",
        "",
        `Product: ${product}`,
        `Category: ${category}`,
        `Destination market: ${market}`,
        "Unit price: To be confirmed",
        `MOQ: ${trustValue(trust.moq, "To be confirmed")}`,
        `Lead time: ${trustValue(trust.leadTime, "To be confirmed")}`,
        "Incoterms: EXW / FOB / CIF to be selected",
        "Payment terms: T/T or mutually agreed terms",
        `OEM/ODM availability: ${trustValue(trust.oemOdm, "To be confirmed")}`,
        `Packaging option: ${trustValue(trust.packaging, "Standard export packaging / local label option")}`,
        "Validity: 14-30 days after quotation issue",
        "",
        "Notes:",
        "- Final pricing may vary by order quantity, packaging, label localization, and destination logistics.",
        "- Claims, labels, and required certificates must be reviewed before shipment.",
      ].join("\n"),
      checklist: ["단가", "MOQ", "납기", "Incoterms", "결제 조건", "OEM/ODM", "현지 라벨"],
    },
    {
      title: "Pre-shipment checklist",
      purpose: "샘플 또는 초도 물량 출하 전에 누락을 줄이는 운영 체크리스트입니다.",
      body: [
        "Pre-shipment Checklist",
        "",
        `Product name: ${product}`,
        `Destination country/market: ${market}`,
        "Buyer: To be confirmed",
        "Shipment date: To be confirmed",
        "",
        "Required documents:",
        "[ ] Commercial Invoice",
        "[ ] Packing List",
        "[ ] Certificate of Origin",
        "[ ] Test report / COA if applicable",
        "[ ] Certification copies if requested",
        "[ ] Label artwork approval",
        "[ ] Product and package photos",
        "",
        "Final check:",
        "[ ] Quantity confirmed",
        "[ ] Packaging confirmed",
        "[ ] Local language label checked",
        "[ ] Claims reviewed for target market",
        "[ ] Address and consignee confirmed",
        "[ ] Forwarder and tracking confirmed",
      ].join("\n"),
      checklist: ["CI", "Packing List", "원산지", "COA/시험자료", "라벨", "수량", "배송 정보"],
    },
    {
      title: "Trust information block",
      purpose: "상세페이지, SNS, 제안서에 공통으로 사용할 신뢰 정보 문구입니다.",
      body: [
        "Trust Information",
        "",
        `Origin: ${trustValue(trust.origin, "Korea")}`,
        `Manufacturing country: ${trustValue(trust.manufactureCountry, "Korea")}`,
        `Certifications: ${trustValue(trust.certifications, "To be confirmed")}`,
        `Test reports: ${trustValue(trust.testReports, "To be confirmed")}`,
        `Patent / trademark: ${trustValue(trust.patents, "To be confirmed")}`,
        `Export history: ${trustValue(trust.exportHistory, "To be confirmed")}`,
        "",
        "Recommended public wording:",
        `${product} is presented with product information, origin details, and available trust materials so buyers can review the product before discussion.`,
        "",
        "Compliance note:",
        `Before publishing in ${market}, review advertising claims, ingredient/specification display, label wording, and import requirements. Avoid guaranteed effects, disease treatment claims, or unsupported before-after promises.`,
      ].join("\n"),
      checklist: ["원산지", "제조국", "인증서", "시험성적서", "특허/상표", "수출 이력", "광고 표현 검수"],
    },
    {
      title: "Buyer follow-up message",
      purpose: "샘플 발송 또는 제안 후 후속 연락에 사용하는 짧은 메시지입니다.",
      body: [
        `Hello, this is a quick follow-up regarding ${product}.`,
        "",
        `We can provide additional product images, specification details, quotation conditions, and sample discussion for the ${market} market.`,
        "",
        "Could you let us know which point is most important for your review?",
        "- Price and MOQ",
        "- Certification or test report",
        "- Packaging and local label",
        "- Sample availability",
        "- Distribution or retail channel fit",
        "",
        "Once we know your priority, we will prepare the next material accordingly.",
      ].join("\n"),
      checklist: ["문의 목적", "우선 검토 항목", "다음 자료", "응답 기한", "담당자"],
    },
  ];
}

export function buildOperationItemsForProject(
  input: ProjectInputState,
  settings: KexportSettings
): OperationItem[] {
  const product = productName(input);
  const market = marketName(input, settings);
  const category = categoryName(input, settings);
  const hasSource = input.files.length > 0 || input.links.length > 0;
  const hasTrust = Boolean(
    firstFilled(
      input.trust.certifications,
      input.trust.testReports,
      input.trust.origin,
      input.trust.moq,
      input.trust.leadTime
    )
  );

  return [
    {
      title: "가입/회사 기본 정보 확인",
      owner: "회사 관리자",
      status: "done",
      due: "오늘",
      memo: `${settings.profile.company || settings.brandGuide.brandName} 계정 기준으로 브랜드명, 기본 CTA, 대상국 ${market}, 카테고리 ${category} 설정을 확인합니다.`,
    },
    {
      title: "제품 링크와 이미지 소스 정리",
      owner: "브랜드 담당자",
      status: hasSource ? "done" : "doing",
      due: "콘텐츠 생성 전",
      memo: `${product}의 자사 이미지, 제품 URL, 경쟁사 URL을 분리합니다. 경쟁사 이미지는 분석 참고로만 사용하고 최종 산출물에는 넣지 않습니다.`,
    },
    {
      title: "상세페이지 현지화본 검수",
      owner: "마케팅 담당자",
      status: "doing",
      due: "SNS 생성 전",
      memo: `${market} 고객에게 보이는 최종 언어만 남았는지, H1/H2/H3 구조와 이미지 위 카피가 실제 광고 문구인지 확인합니다.`,
    },
    {
      title: "SNS 채널별 게시물 생성/저장",
      owner: "SNS 담당자",
      status: "todo",
      due: "상세페이지 확정 후",
      memo: `${settings.social.platforms.join(", ")} 각각에서 보기, 편집, 저장을 따로 확인합니다. Facebook은 댓글/문의, Instagram은 저장/공유, LinkedIn은 바이어 근거 중심으로 분리합니다.`,
    },
    {
      title: "무역서류 패키지 완성",
      owner: "무역 담당자",
      status: hasTrust ? "doing" : "todo",
      due: "바이어 제안 전",
      memo: `${product}의 MOQ, 납기, 인증/시험자료, 원산지, OEM/ODM, 패키징 조건을 문서별로 채워 바이어 응대에 바로 쓰도록 만듭니다.`,
    },
    {
      title: "게시/제안 후속조치",
      owner: "영업 담당자",
      status: "todo",
      due: "게시 후 24-72시간",
      memo: `댓글, DM, 바이어 회신을 제품 문의/샘플 요청/견적 요청/유통 상담으로 분류하고 다음 액션을 기록합니다.`,
    },
    {
      title: "출하 전 품질/규제 체크",
      owner: "수출 운영 담당자",
      status: "todo",
      due: "샘플 또는 초도 출하 전",
      memo: `${market} 기준 라벨, 성분/스펙 표기, 광고 표현, CI, Packing List, Certificate of Origin, COA 필요 여부를 확인합니다.`,
    },
  ];
}
