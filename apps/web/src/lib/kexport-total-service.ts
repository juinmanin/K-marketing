export type ServiceStatus = "ready" | "active" | "next";

export interface TotalServiceModule {
  id: string;
  title: string;
  subtitle: string;
  status: ServiceStatus;
  href: string;
  deliverables: string[];
}

export interface TargetMarketPlaybook {
  market: string;
  language: string;
  tone: string;
  priorityChannels: string[];
  complianceFocus: string[];
}

export interface SocialChannelPlan {
  channel: string;
  role: string;
  outputs: string[];
  format: string;
}

export interface TradeDocumentPack {
  title: string;
  purpose: string;
  documents: string[];
}

export interface OperationStep {
  title: string;
  owner: string;
  outputs: string[];
}

export const totalServiceModules: TotalServiceModule[] = [
  {
    id: "market-intake",
    title: "수출 브리프 수집",
    subtitle: "제품 URL, 경쟁사 URL, 인증서, 이미지, 타깃 국가 정보를 하나로 정리합니다.",
    status: "active",
    href: "/project/new/input",
    deliverables: ["제품/경쟁사 소스 분리", "국가/카테고리 브리프", "신뢰정보 체크"],
  },
  {
    id: "detail-page",
    title: "국가별 상세페이지 제작",
    subtitle: "H1/H2/H3 구조, 제품 이미지 오버레이, 현지 언어 카피를 편집합니다.",
    status: "active",
    href: "/project/new/editor",
    deliverables: ["상세페이지 섹션", "이미지 레이어 편집", "현지화 최종본"],
  },
  {
    id: "social",
    title: "SNS 게시물 패키지",
    subtitle: "Instagram, Facebook, LinkedIn, 쇼츠용 문구와 이미지 기획을 생성합니다.",
    status: "ready",
    href: "/social-planner",
    deliverables: ["채널별 카피", "해시태그", "이미지/영상 프롬프트"],
  },
  {
    id: "documents",
    title: "수출/무역 서류",
    subtitle: "바이어 제안, 견적, 패킹, 인보이스, 인증 확인 문서를 업무 흐름에 맞게 준비합니다.",
    status: "ready",
    href: "/trade-documents",
    deliverables: ["바이어 제안서", "견적/인보이스", "서류 체크리스트"],
  },
  {
    id: "operations",
    title: "수출 운영 관리",
    subtitle: "샘플 발송, MOQ, 납기, OEM/ODM, 바이어 후속 대응을 한 화면에서 추적합니다.",
    status: "ready",
    href: "/export-operations",
    deliverables: ["운영 체크리스트", "담당자 핸드오프", "출하 전 점검"],
  },
  {
    id: "quality",
    title: "품질/규제 검토",
    subtitle: "국가별 표현 리스크, 인증 필요정보, 과장광고 위험 문구를 분리합니다.",
    status: "next",
    href: "/export-operations",
    deliverables: ["규제 리스크 표시", "신뢰요소 누락 확인", "게시 전 승인"],
  },
];

export const targetMarketPlaybooks: TargetMarketPlaybook[] = [
  {
    market: "일본",
    language: "日本語",
    tone: "정갈함, 신뢰감, 사용감 중심",
    priorityChannels: ["Rakuten 상세페이지", "Instagram", "LINE용 짧은 안내"],
    complianceFocus: ["효능 단정 표현 주의", "성분/시험자료 근거", "과장된 전후 비교 제한"],
  },
  {
    market: "말레이시아",
    language: "Bahasa Melayu / English",
    tone: "프리미엄이지만 이해 쉬운 실용 톤",
    priorityChannels: ["Shopee/Lazada 상세페이지", "Facebook", "TikTok Shop"],
    complianceFocus: ["Halal/인증 표기 확인", "가격/배송 조건 명확화", "영문 병행 표기"],
  },
  {
    market: "미국",
    language: "English",
    tone: "명확한 가치 제안, 리뷰/근거 중심",
    priorityChannels: ["Amazon listing", "LinkedIn buyer deck", "Instagram"],
    complianceFocus: ["FDA/FTC 표현 리스크", "claim substantiation", "원산지/제조국 표시"],
  },
  {
    market: "베트남",
    language: "Tiếng Việt / English",
    tone: "가격 가치, 사용 장면, 유통 파트너 신뢰",
    priorityChannels: ["Facebook commerce", "TikTok", "바이어 제안서"],
    complianceFocus: ["수입 유통 서류", "라벨 현지화", "인증 번역"],
  },
];

export const socialChannelPlans: SocialChannelPlan[] = [
  {
    channel: "Instagram",
    role: "소비자 관심 유도",
    format: "1:1, 4:5 carousel",
    outputs: ["후킹 문구 3안", "카드별 짧은 카피", "해시태그 12개"],
  },
  {
    channel: "Facebook",
    role: "국가별 커뮤니티/리테일 문의",
    format: "feed post + product image",
    outputs: ["긴 설명형 게시글", "댓글 유도 CTA", "배송/문의 문구"],
  },
  {
    channel: "LinkedIn",
    role: "바이어/유통사 제안",
    format: "B2B post + one-page brief",
    outputs: ["바이어용 요약", "MOQ/납기 포인트", "파트너십 CTA"],
  },
  {
    channel: "Shorts / Reels / TikTok",
    role: "사용법과 변화 장면을 짧게 전달",
    format: "9:16 storyboard",
    outputs: ["5컷 스토리보드", "자막 카피", "촬영/생성 프롬프트"],
  },
];

export const tradeDocumentPacks: TradeDocumentPack[] = [
  {
    title: "바이어 제안 패키지",
    purpose: "첫 문의 또는 샘플 제안에 바로 보낼 수 있는 기본 세트입니다.",
    documents: ["회사/브랜드 소개", "제품 요약서", "MOQ/납기/OEM 안내", "문의 CTA 메일"],
  },
  {
    title: "견적/거래 조건 패키지",
    purpose: "가격 협의와 주문 전 조건 확인에 필요한 문서입니다.",
    documents: ["Quotation", "Proforma Invoice", "Incoterms 조건", "결제/리드타임 안내"],
  },
  {
    title: "출하 준비 패키지",
    purpose: "샘플 또는 초도 물량 출하 전 체크해야 할 문서입니다.",
    documents: ["Commercial Invoice", "Packing List", "COA/시험성적서", "원산지/라벨 확인"],
  },
  {
    title: "규제/신뢰정보 패키지",
    purpose: "국가별 상세페이지와 바이어 검토에 함께 쓰는 근거 자료입니다.",
    documents: ["인증서 목록", "성분/스펙 표", "클레임 근거", "주의 문구/면책 문구"],
  },
];

export const operationSteps: OperationStep[] = [
  {
    title: "소스 수집",
    owner: "브랜드 담당자",
    outputs: ["제품 URL", "경쟁사 URL", "원본 이미지", "인증/스펙 자료"],
  },
  {
    title: "국가별 전략",
    owner: "마케팅/무역 담당자",
    outputs: ["타깃 국가", "채널 우선순위", "규제 주의사항", "바이어/소비자 메시지"],
  },
  {
    title: "콘텐츠 제작",
    owner: "KExport AI 편집기",
    outputs: ["상세페이지", "SNS 게시물", "이미지 배너", "현지화 카피"],
  },
  {
    title: "무역 서류 준비",
    owner: "수출 운영 담당자",
    outputs: ["견적서", "인보이스", "패킹리스트", "인증/시험 자료"],
  },
  {
    title: "게시/제안/후속",
    owner: "영업 담당자",
    outputs: ["게시 전 검수", "바이어 발송", "문의 기록", "다음 액션"],
  },
];

export const totalServiceMetrics = [
  { label: "지원 국가", value: "12+", detail: "일본, 미국, 말레이시아, 베트남 등" },
  { label: "콘텐츠 산출물", value: "9종", detail: "상세페이지, SNS, 숏폼, 바이어 제안" },
  { label: "무역 문서", value: "14종", detail: "견적, PI, CI, Packing List, 인증자료" },
  { label: "운영 단계", value: "5단계", detail: "수집부터 게시/후속까지" },
];
