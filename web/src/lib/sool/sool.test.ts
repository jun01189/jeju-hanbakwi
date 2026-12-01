import { describe, expect, it } from "vitest";
import { rankSoolTypes, tasteDistance, SOOL_TYPES } from "./finder";
import { mapEmbedUrl, mapSearchUrl } from "./maps";
import { eventStatus } from "./events";

describe("나만의 술 찾기 점수", () => {
  it("같은 맛이면 거리 0, 일치율 100", () => {
    const soju = SOOL_TYPES.find((t) => t.id === "soju")!;
    expect(tasteDistance(soju.taste, soju.taste)).toBe(0);
    expect(rankSoolTypes(soju.taste)[0]).toMatchObject({ id: "soju", match: 100 });
  });

  it("달고 새콤하고 가벼운 맛을 고르면 과실주가 1등", () => {
    const result = rankSoolTypes({ sweet: 5, sour: 4, aroma: 4, body: 0 });
    expect(result[0].id).toBe("fruit");
  });

  it("결과는 일치율이 높은 순서이고 모든 종류가 0~100 안에 있다", () => {
    const result = rankSoolTypes({ sweet: 0, sour: 5, aroma: 0, body: 5 });
    expect(result).toHaveLength(SOOL_TYPES.length);
    for (let i = 1; i < result.length; i++) expect(result[i - 1].match).toBeGreaterThanOrEqual(result[i].match);
    for (const r of result) expect(r.match).toBeGreaterThanOrEqual(0);
  });
});

describe("지도 주소", () => {
  it("검색어를 주소에 안전하게 넣는다", () => {
    expect(mapSearchUrl("naver", " 제주 애월 ")).toBe(`https://map.naver.com/p/search/${encodeURIComponent("제주 애월")}`);
    expect(mapSearchUrl("kakao", "a&b")).toBe("https://map.kakao.com/?q=a%26b");
    expect(mapSearchUrl("google", "x")).toContain("api=1&query=x");
  });

  it("화면 안 지도는 embed 주소를 쓴다", () => {
    expect(mapEmbedUrl("제주", 10)).toMatch(/output=embed$/);
    expect(mapEmbedUrl("제주", 10)).toContain("z=10");
  });
});

describe("행사 진행 상태", () => {
  const today = new Date("2026-12-01T09:00:00+09:00");
  it("끝난 날이 지났으면 종료", () => {
    expect(eventStatus("2026-11-15", today)).toBe("ended");
  });
  it("끝나는 날 당일은 아직 진행", () => {
    expect(eventStatus("2026-12-01", today)).toBe("upcoming");
  });
  it("날짜를 모르면 일정 확인 필요", () => {
    expect(eventStatus(null, today)).toBe("unknown");
  });
});
