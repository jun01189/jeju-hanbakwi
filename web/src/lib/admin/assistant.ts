// AI 도우미 대화의 계산(서버에 보낼 앞 대화 · 값 보여 주기 · 처음 질문). 화면 없이 테스트합니다.
import type { AdminChatTurn } from "@/lib/types";

/** 처음 열었을 때 눌러 볼 수 있는 질문. 누르면 입력칸에 채워지고, [ ] 부분을 바꿔 보냅니다.
 *  서버(admin_assistant.py)가 실제로 할 수 있는 일만 둡니다: 살펴보기 · 전화번호 · 다듬기. */
export const STARTER_GROUPS: { title: string; asks: string[] }[] = [
  {
    title: "살펴보기",
    asks: ["손볼 곳을 우선순위대로 정리해 줘", "좌표가 없거나 제주 밖인 곳을 알려 줘", "사진 출처나 도수가 빠진 술을 알려 줘"],
  },
  {
    title: "전화번호",
    asks: ["전화번호 없는 곳을 카카오맵에서 찾아 줘", "[곳 이름] 전화번호를 [064-000-0000] 으로 넣어 줘"],
  },
  {
    title: "고치기 · 다듬기",
    asks: ["[판매처 이름] 소개를 한 문장으로 다듬어 줘", "[곳 이름] 주소를 [새 주소] 로 바꿔 줘", "[명소 이름] 지역을 [동부 · 표선] 으로 바꿔 줘"],
  },
];

/** 도우미가 못 하는 일(다른 메뉴나 note.json 에서) */
export const CANNOT = "이름 · 술 정보 · 사진은 바꿀 수 없어요(note.json 수정 후 배포). 사용자 · AI 사용량은 위쪽 메뉴에서 봐요.";

/** 예시 질문에서 바꿔 적을 [ ] 부분이 남았는지 */
export const hasBlank = (text: string) => /\[[^\]]*\]/.test(text);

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
