// 고른 언어를 브라우저 저장소(localStorage)에 기억합니다. 다시 와도 그 언어로 보입니다.
// useSyncExternalStore 로 읽어, 서버에서 미리 그릴 때(한국어)와 브라우저에서 그릴 때가 어긋나도 React 가 맞춰 다시 그립니다.
import { DEFAULT_LANG, isLang, type Lang } from "./index";

const KEY = "jeju-note-lang";
const listeners = new Set<() => void>();

export function subscribeLang(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLang(): Lang {
  try {
    const saved = window.localStorage.getItem(KEY);
    return isLang(saved) ? saved : DEFAULT_LANG;
  } catch {
    // 저장소를 막아 둔 브라우저(사생활 보호 모드 등)에서도 화면이 죽지 않게
    return DEFAULT_LANG;
  }
}

export const getLangOnServer = (): Lang => DEFAULT_LANG;

export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // 기억하지 못해도 이번 화면에서는 바뀌도록 아래 알림은 그대로 보냅니다
  }
  listeners.forEach((listener) => listener());
}
