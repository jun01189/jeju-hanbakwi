import { describe, expect, it } from "vitest";
import { shouldAutoPlay, stepIndex, swipeStep } from "./slide";

describe("stepIndex — 앞 · 뒤로 넘기기", () => {
  it("다음 칸으로 가고, 끝에서는 처음으로 돕니다", () => {
    expect(stepIndex(0, 1, 5)).toBe(1);
    expect(stepIndex(4, 1, 5)).toBe(0);
  });
  it("처음에서 앞으로 가면 끝으로 갑니다", () => {
    expect(stepIndex(0, -1, 5)).toBe(4);
  });
  it("축제가 없으면 0", () => {
    expect(stepIndex(3, 1, 0)).toBe(0);
  });
});

describe("shouldAutoPlay — 자동 넘김", () => {
  it("두 장 이상이고 멈춤 · 움직임 줄이기가 아닐 때만", () => {
    expect(shouldAutoPlay({ count: 5, paused: false, reducedMotion: false })).toBe(true);
    expect(shouldAutoPlay({ count: 5, paused: true, reducedMotion: false })).toBe(false);
    expect(shouldAutoPlay({ count: 5, paused: false, reducedMotion: true })).toBe(false);
    expect(shouldAutoPlay({ count: 1, paused: false, reducedMotion: false })).toBe(false);
  });
});

describe("swipeStep — 손가락으로 밀기", () => {
  it("왼쪽으로 밀면 다음, 오른쪽으로 밀면 앞", () => {
    expect(swipeStep(-80)).toBe(1);
    expect(swipeStep(80)).toBe(-1);
  });
  it("짧게 움직이면 넘기지 않음(누르기)", () => {
    expect(swipeStep(10)).toBe(0);
    expect(swipeStep(-39)).toBe(0);
  });
});
