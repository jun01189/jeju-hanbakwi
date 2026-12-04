// 성인 확인 답은 "지금 열린 화면" 에만 기억합니다(브라우저 저장소에 남기지 않음).
// 저장소에 남기면 한 번 답한 뒤로는 새로고침 · 다시 방문 때 묻지 않아서, 새로고침할 때마다 다시 묻도록 메모리에만 둡니다.
// 메뉴를 옮겨 다니는 동안(페이지 새로 불러오기 없음)은 답이 그대로 유지됩니다.
// useSyncExternalStore 로 읽어 서버에서 미리 그릴 때와 브라우저에서 그릴 때가 어긋나지 않게 합니다.
const listeners = new Set<() => void>();
let adultAnswer: "yes" | "no" | null = null;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ── 성인 확인: "yes" | "no" | null(아직 답하지 않음). 서버에서는 "pending" ──
export type AdultAnswer = "yes" | "no" | null | "pending";
export const getAdult = (): AdultAnswer => adultAnswer;
export const getAdultOnServer = (): AdultAnswer => "pending";
export const setAdult = (answer: "yes" | "no" | null) => {
  adultAnswer = answer;
  listeners.forEach((listener) => listener());
};
