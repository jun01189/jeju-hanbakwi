import { describe, expect, it } from "vitest";
import { axisPercent, drinkLabel, duplicateNames, shareCardFileName } from "./pure";
import { parseAdult } from "./storage";

describe("같은 이름의 술 구분", () => {
  it("두 번 이상 나오는 이름만 고름", () => {
    expect([...duplicateNames(["오메기술", "연하", "오메기술", "고소리술", "고소리술"])]).toEqual(["오메기술", "고소리술"]);
  });
  it("같은 이름이면 양조장을 붙이고, 아니면 이름만", () => {
    const dup = new Set(["오메기술"]);
    expect(drinkLabel({ name: "오메기술", maker: "제주술익는집" }, dup)).toBe("오메기술 · 제주술익는집");
    expect(drinkLabel({ name: "오메기술", maker: null }, dup)).toBe("오메기술");
    expect(drinkLabel({ name: "연하", maker: "이시보" }, dup)).toBe("연하");
  });
});

describe("공유 카드", () => {
  it("0~5 값을 막대 길이로", () => {
    expect([0, 1, 5, 7, -1].map((v) => axisPercent(v))).toEqual([0, 20, 100, 100, 0]);
  });
  it("파일 이름에 못 쓰는 글자를 뺌", () => {
    expect(shareCardFileName("별그리안 초설감")).toBe("jeju-sool-별그리안-초설감.png");
    expect(shareCardFileName('a/b:c?')).toBe("jeju-sool-abc.png");
    expect(shareCardFileName("  ")).toBe("jeju-sool-card.png");
  });
});

describe("성인 확인 저장 값", () => {
  it("yes · no 만 답으로 보고, 나머지는 아직 답하지 않음", () => {
    expect(parseAdult("yes")).toBe("yes");
    expect(parseAdult("no")).toBe("no");
    expect(parseAdult(null)).toBeNull();
    expect(parseAdult("true")).toBeNull();
  });
});
