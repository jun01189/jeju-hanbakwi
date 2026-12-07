// 관리자 화면의 숫자 · 날짜 · 막대 길이 계산. 화면 없이 테스트합니다.

/** AI 사용량 기간 칩(서버는 1~90일) */
export const USAGE_DAYS = [7, 30, 90];

/** 1234567 → "1,234,567" */
export function formatNumber(value: number): string {
  return value.toLocaleString("ko-KR");
}

/** 서버가 주는 시각(ISO) → "2026-12-07". 형식이 이상하면 그대로 돌려줍니다 */
export function shortDate(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : iso;
}

/** 막대 길이(%) — 가장 큰 값이 100. 모두 0이면 0(빈 막대) */
export function barPercent(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.max(2, Math.round((value / max) * 100)); // 아주 작은 값도 보이게 최소 2%
}

/** 전체 요청 중 AI 가 답한 비율(%) */
export function aiShare(aiRequests: number, requests: number): number {
  return requests > 0 ? Math.round((aiRequests / requests) * 100) : 0;
}
