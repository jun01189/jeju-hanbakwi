import { describe, expect, it } from "vitest";
import { mapEmbedUrl, mapSearchUrl } from "./maps";
import { placeQuery } from "./data";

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

describe("지도 검색어", () => {
  it("주소가 있으면 주소, 없으면 '제주 + 이름'", () => {
    expect(placeQuery({ address: "제주시 애월읍", name: "가" })).toBe("제주시 애월읍");
    expect(placeQuery({ address: null, name: "제주한잔" })).toBe("제주 제주한잔");
  });
});
