import { describe, expect, it } from "vitest";
import { STARTER_GROUPS, editKey, hasBlank, historyFor, showValue } from "./assistant";

describe("AI 도우미 계산", () => {
  it("앞 대화는 최근 8개, 한 줄 1000자까지만 보낸다", () => {
    const turns = Array.from({ length: 10 }, (_, i) => ({ role: "user" as const, text: `질문 ${i}` }));
    expect(historyFor(turns).map((t) => t.text)).toEqual(turns.slice(2).map((t) => t.text));
    expect(historyFor([{ role: "bot", text: "가".repeat(1200) }])[0].text).toHaveLength(1000);
  });

  it("빈 값은 (없음)으로 보여 준다", () => {
    expect(showValue(null)).toBe("(없음)");
    expect(showValue("")).toBe("(없음)");
    expect(showValue(33.5)).toBe("33.5");
  });

  it("같은 곳의 같은 칸은 같은 열쇠", () => {
    expect(editKey({ section: "판매처", id: "pickpick", field: "phone" })).toBe("판매처|pickpick|phone");
  });
});

describe("예시 질문", () => {
  it("[ ] 부분이 남아 있으면 아직 보낼 수 없다", () => {
    expect(hasBlank("[곳 이름] 전화번호를 [064-000-0000] 으로 넣어 줘")).toBe(true);
    expect(hasBlank("픽픽 전화번호를 064-760-1234 로 넣어 줘")).toBe(false);
  });

  it("묶음마다 예시가 있고 겹치지 않는다", () => {
    const asks = STARTER_GROUPS.flatMap((g) => g.asks);
    expect(STARTER_GROUPS.every((g) => g.asks.length > 0)).toBe(true);
    expect(new Set(asks).size).toBe(asks.length);
  });
});
