// 행사의 진행 상태를 계산하는 순수 함수. 날짜를 비교만 하므로 화면 없이 테스트합니다.

export type EventStatus = "upcoming" | "ended" | "unknown";

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  upcoming: "진행 중·예정",
  ended: "종료",
  unknown: "일정 확인 필요",
};

/** endDate(YYYY-MM-DD, 한국 시간 기준 마지막 날)가 오늘보다 앞이면 종료입니다 */
export function eventStatus(endDate: string | null, today: Date = new Date()): EventStatus {
  if (!endDate) return "unknown";
  // 마지막 날 23:59:59 (한국 시간)까지는 진행 중으로 봅니다
  const end = new Date(`${endDate}T23:59:59+09:00`);
  return end.getTime() < today.getTime() ? "ended" : "upcoming";
}
