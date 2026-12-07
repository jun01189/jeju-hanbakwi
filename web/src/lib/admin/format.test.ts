import { describe, expect, it } from "vitest";
import { aiShare, barPercent, formatNumber, shortDate } from "./format";

describe("관리자 숫자 · 날짜", () => {
  it("숫자에 쉼표를 넣는다", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
  });

  it("시각을 날짜만 남긴다", () => {
    expect(shortDate("2026-12-07T03:04:05+00:00")).toBe("2026-12-07");
    expect(shortDate("모름")).toBe("모름");
  });

  it("막대 길이는 가장 큰 값을 100으로, 작은 값도 조금은 보인다", () => {
    expect(barPercent(50, 100)).toBe(50);
    expect(barPercent(1, 1000)).toBe(2);
    expect(barPercent(0, 100)).toBe(0);
    expect(barPercent(5, 0)).toBe(0);
  });

  it("AI 가 답한 비율", () => {
    expect(aiShare(3, 4)).toBe(75);
    expect(aiShare(0, 0)).toBe(0);
  });
});
