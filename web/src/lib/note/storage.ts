// 성인 확인 답은 "이 탭을 닫을 때까지"(sessionStorage) 기억합니다.
// 예전에는 메모리에만 두어 새로고침 · 주소로 바로 들어올 때마다 다시 물어 번거로웠습니다.
// 탭을 닫거나 바닥글의 [나이 확인 다시 하기]를 누르면 다시 묻습니다(localStorage 처럼 오래 남기지 않음).
// useSyncExternalStore 로 읽어 서버에서 미리 그릴 때와 브라우저에서 그릴 때가 어긋나지 않게 합니다.
const KEY = "jeju-note-adult";
const listeners = new Set<() => void>();
let adultAnswer: "yes" | "no" | null | undefined; // undefined: 아직 저장소를 읽지 않음

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 저장된 글을 답으로 바꿉니다. 모르는 값이면 답하지 않은 것으로 봅니다 */
export function parseAdult(saved: string | null): "yes" | "no" | null {
  return saved === "yes" || saved === "no" ? saved : null;
}

function readSaved(): "yes" | "no" | null {
  try {
    return parseAdult(window.sessionStorage.getItem(KEY));
  } catch {
    return null; // 저장소를 막아 둔 브라우저에서도 화면은 그대로(매번 물음)
  }
}

// ── 성인 확인: "yes" | "no" | null(아직 답하지 않음). 서버에서는 "pending" ──
export type AdultAnswer = "yes" | "no" | null | "pending";
export const getAdult = (): AdultAnswer => {
  if (adultAnswer === undefined) adultAnswer = readSaved();
  return adultAnswer;
};
export const getAdultOnServer = (): AdultAnswer => "pending";
export const setAdult = (answer: "yes" | "no" | null) => {
  adultAnswer = answer;
  try {
    if (answer) window.sessionStorage.setItem(KEY, answer);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // 저장하지 못해도 지금 화면에서는 답이 유지됩니다
  }
  listeners.forEach((listener) => listener());
};
