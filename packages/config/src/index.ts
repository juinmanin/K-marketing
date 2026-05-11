// @kexport/config - 현지화 규칙 & 스키마 설정
// 국가별 수출 규칙, 카테고리 정의 등이 여기에 추가됩니다.

export const SUPPORTED_COUNTRIES = [
  { code: "US", name: "United States", currency: "USD" },
  { code: "JP", name: "Japan", currency: "JPY" },
  { code: "CN", name: "China", currency: "CNY" },
  { code: "VN", name: "Vietnam", currency: "VND" },
  { code: "TH", name: "Thailand", currency: "THB" },
  { code: "ID", name: "Indonesia", currency: "IDR" },
] as const;

export const PRODUCT_CATEGORIES = [
  "food",
  "cosmetics",
  "electronics",
  "fashion",
  "health",
  "household",
] as const;

export type CountryCode = (typeof SUPPORTED_COUNTRIES)[number]["code"];
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
