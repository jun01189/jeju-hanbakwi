import { describe, expect, it } from "vitest";
import { buildQuery } from "./api";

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
