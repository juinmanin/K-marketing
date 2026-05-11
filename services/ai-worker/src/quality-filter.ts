interface QualityResult {
  passed: boolean;
  warnings: string[];
}

/**
 * 생성된 콘텐츠의 품질을 검사합니다.
 * - 금지어 체크
 * - 국가별 금기 표현 확인
 * - HTML 유효성 기본 검사
 */
export function checkProhibitedContent(
  html: string,
  country: string
): QualityResult {
  const warnings: string[] = [];
  const lowerHtml = html.toLowerCase();

  // 공통 금지 표현
  const globalProhibited = [
    "100% guaranteed",
    "no side effects",
    "instant results",
    "miracle cure",
    "scientifically proven to cure",
  ];

  for (const term of globalProhibited) {
    if (lowerHtml.includes(term.toLowerCase())) {
      warnings.push(`금지 표현 발견: "${term}"`);
    }
  }

  // 국가별 추가 검사
  const countryChecks: Record<string, string[]> = {
    US: ["fda approved treatment", "clinically proven to cure"],
    JP: ["確実に治る", "副作用なし"],
    CN: ["国家认证治疗", "无副作用"],
  };

  const checks = countryChecks[country] || [];
  for (const term of checks) {
    if (lowerHtml.includes(term.toLowerCase())) {
      warnings.push(`${country} 금지 표현: "${term}"`);
    }
  }

  // HTML 기본 검사
  if (!html.includes("<html") && !html.includes("<body")) {
    warnings.push("HTML 구조 불완전: <html> 또는 <body> 태그 누락");
  }

  if (html.length < 500) {
    warnings.push("콘텐츠가 너무 짧음 (500자 미만)");
  }

  return {
    passed: warnings.length === 0,
    warnings,
  };
}
