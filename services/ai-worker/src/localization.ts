/**
 * 국가별/카테고리별 현지화 규칙을 반환합니다.
 * TODO: DB에서 가져오도록 변경 예정 (현재는 하드코딩)
 */
export function getLocalizationRules(country: string, category: string) {
  const base = RULES_BY_COUNTRY[country] || RULES_BY_COUNTRY["US"];
  const categoryRules = CATEGORY_RULES[category] || CATEGORY_RULES["food"];

  return {
    requiredSections: [
      ...base.requiredSections,
      ...categoryRules.requiredSections,
    ],
    prohibitedTerms: [
      ...base.prohibitedTerms,
      ...categoryRules.prohibitedTerms,
    ],
    toneGuide: base.toneGuide,
    legalNotices: [
      ...base.legalNotices,
      ...categoryRules.legalNotices,
    ],
  };
}

const RULES_BY_COUNTRY: Record<string, {
  requiredSections: string[];
  prohibitedTerms: string[];
  toneGuide: string;
  legalNotices: string[];
}> = {
  US: {
    requiredSections: ["Product Overview", "Specifications", "Shipping Info", "Reviews"],
    prohibitedTerms: ["cure", "miracle", "guaranteed results"],
    toneGuide: "Professional, friendly, benefit-focused. Use American English.",
    legalNotices: ["FDA disclaimer required for supplements", "FTC endorsement guidelines"],
  },
  JP: {
    requiredSections: ["商品概要", "仕様", "配送情報", "レビュー"],
    prohibitedTerms: ["治す", "奇跡", "確実な効果"],
    toneGuide: "Polite, detailed, quality-focused. Use formal Japanese (desu/masu).",
    legalNotices: ["景品表示法 compliance required", "特定商取引法表示"],
  },
  CN: {
    requiredSections: ["产品概述", "规格参数", "物流信息", "用户评价"],
    prohibitedTerms: ["治愈", "奇迹", "保证效果"],
    toneGuide: "Professional, feature-rich, value-oriented. Simplified Chinese.",
    legalNotices: ["CCC certification notice if applicable", "Cross-border e-commerce disclaimer"],
  },
  VN: {
    requiredSections: ["Tổng quan sản phẩm", "Thông số", "Vận chuyển", "Đánh giá"],
    prohibitedTerms: ["chữa bệnh", "phép màu"],
    toneGuide: "Warm, approachable, focus on value for money. Vietnamese language.",
    legalNotices: ["Import certification notice"],
  },
  TH: {
    requiredSections: ["ภาพรวมสินค้า", "ข้อมูลจำเพาะ", "การจัดส่ง", "รีวิว"],
    prohibitedTerms: ["รักษา", "ปาฏิหาริย์"],
    toneGuide: "Friendly, polite, emphasis on quality. Thai language.",
    legalNotices: ["อย. certification notice for food/cosmetics"],
  },
};

const CATEGORY_RULES: Record<string, {
  requiredSections: string[];
  prohibitedTerms: string[];
  legalNotices: string[];
}> = {
  food: {
    requiredSections: ["Ingredients", "Nutrition Facts", "Storage Instructions", "Allergen Info"],
    prohibitedTerms: ["medicinal", "therapeutic", "prescription"],
    legalNotices: ["Nutritional labeling requirements", "Allergen declaration mandatory"],
  },
  cosmetics: {
    requiredSections: ["Key Ingredients", "How to Use", "Skin Type Guide", "Before/After"],
    prohibitedTerms: ["permanent", "surgery-like", "medical-grade"],
    legalNotices: ["INCI ingredient listing required", "Animal testing disclosure"],
  },
  electronics: {
    requiredSections: ["Technical Specs", "Package Contents", "Warranty", "Compatibility"],
    prohibitedTerms: ["unbreakable", "lifetime guarantee"],
    legalNotices: ["CE/FCC marking requirements", "Battery disposal notice"],
  },
  fashion: {
    requiredSections: ["Material", "Size Guide", "Care Instructions", "Styling Tips"],
    prohibitedTerms: [],
    legalNotices: ["Textile composition labeling"],
  },
  health: {
    requiredSections: ["Ingredients", "Dosage", "Warnings", "Clinical Studies"],
    prohibitedTerms: ["cure", "diagnose", "treat disease", "FDA approved treatment"],
    legalNotices: ["Supplement disclaimer required", "Consult doctor notice"],
  },
};
