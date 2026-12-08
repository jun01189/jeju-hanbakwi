import { describe, expect, it } from "vitest";
import { buildQuery, withLang } from "./api";

describe("buildQuery", () => {
  it("빈 값은 빼고 한글은 인코딩한다", () => {
    expect(buildQuery({ theme: "바다", q: "", size: 6, area: undefined })).toBe(
      `?theme=${encodeURIComponent("바다")}&size=6`,
    );
  });

  it("값이 하나도 없으면 빈 문자열", () => {
    expect(buildQuery({ q: null })).toBe("");
  });
});

describe("withLang", () => {
  it("한국어면 주소 그대로, 다른 언어면 lang 을 붙인다", () => {
    expect(withLang("/note/taste", "ko")).toBe("/note/taste");
    expect(withLang("/note/taste", "en")).toBe("/note/taste?lang=en");
    expect(withLang("/note/x?a=1", "zh")).toBe("/note/x?a=1&lang=zh");
  });
});
