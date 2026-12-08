// 언어 목록과 사전 고르기. 화면은 hooks/useI18n.ts 의 useT() 로 지금 언어의 사전을 받습니다.
// 언어를 하나 더하려면: 사전 파일(예: ja.ts)을 만들고 아래 LANGS · DICTS 에 한 줄씩 더하면 됩니다.
import { en } from "./en";
import { ko, type Dict } from "./ko";
import { zh } from "./zh";

export type { Dict };

/** 고를 수 있는 언어. label 은 그 언어로 쓴 이름(어느 언어 화면에서도 자기 언어를 찾을 수 있게), html 은 <html lang> 값 */
export const LANGS = [
  { code: "ko", label: "한국어", html: "ko" },
  { code: "en", label: "English", html: "en" },
  { code: "zh", label: "中文", html: "zh-Hans" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];

/** 한국어가 기준. 사전을 못 찾으면 한국어로 */
export const DEFAULT_LANG: Lang = "ko";

const DICTS: Record<Lang, Dict> = { ko, en, zh };

export function isLang(value: unknown): value is Lang {
  return LANGS.some((item) => item.code === value);
}

/** 저장소에서 읽은 값처럼 믿을 수 없는 값도 받아, 알 수 없으면 한국어 사전을 돌려줍니다 */
export function dictOf(lang: unknown): Dict {
  return isLang(lang) ? DICTS[lang] : DICTS[DEFAULT_LANG];
}

export function htmlLangOf(lang: Lang): string {
  return LANGS.find((item) => item.code === lang)?.html ?? "ko";
}
