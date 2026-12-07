// AI 도우미 대화의 계산(서버에 보낼 앞 대화 · 값 보여 주기 · 처음 질문). 화면 없이 테스트합니다.
import type { AdminChatTurn } from "@/lib/types";

/** 처음 열었을 때 눌러 볼 수 있는 질문 */
export const STARTERS = [
  "손볼 곳을 우선순위대로 정리해 줘",
  "전화번호가 없는 판매처를 알려 줘",
  "픽픽 전화번호를 064-000-0000 으로 넣어 줘",
];

const HISTORY_TURNS = 8; // 서버가 받는 최대 수(schemas.py AdminAssistantQuery)
const TURN_LIMIT = 1000;

/** 서버에 보낼 앞 대화: 최근 8개, 한 줄 1000자까지 */
export function historyFor(turns: AdminChatTurn[]): AdminChatTurn[] {
  return turns.slice(-HISTORY_TURNS).map((t) => ({ role: t.role, text: t.text.slice(0, TURN_LIMIT) }));
}

/** 칸 값 보여 주기: 비어 있으면 '(없음)' */
export function showValue(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === "" ? "(없음)" : String(value);
}

/** 제안 · 고친 칸을 구분하는 열쇠(같은 곳의 같은 칸) */
export const editKey = (e: { section: string; id: string; field: string }) => `${e.section}|${e.id}|${e.field}`;
