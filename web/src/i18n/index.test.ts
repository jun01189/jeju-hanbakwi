import { describe, expect, it } from "vitest";
import { dictOf, htmlLangOf, isLang, LANGS } from "./index";
import { ko } from "./ko";

describe("i18n", () => {
  it("모르는 언어 값이면 한국어 사전", () => {
    expect(dictOf("fr")).toBe(ko);
    expect(dictOf(null)).toBe(ko);
  });

  it("언어 코드 확인", () => {
    expect(isLang("en")).toBe(true);
    expect(isLang("EN")).toBe(false);
  });

  it("html lang 값", () => {
    expect(htmlLangOf("zh")).toBe("zh-Hans");
  });

  // 타입 검사(tsc)가 키 빠짐을 잡지만, 빈 문자열로 채워 둔 곳은 못 잡으므로 여기서 한 번 더 봅니다
  it("모든 사전에 빈 문구가 없음", () => {
    const empty: string[] = [];
    const walk = (value: unknown, path: string) => {
      if (typeof value === "string" && value.trim() === "") empty.push(path);
      else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`);
    };
    for (const { code } of LANGS) walk(dictOf(code), code);
    expect(empty).toEqual([]);
  });
});
