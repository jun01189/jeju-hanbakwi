import { describe, expect, it } from "vitest";
import type { NoteProductSummary, NoteShop, NoteTasteCategory } from "@/lib/types";
import {
  dexEntries,
  pageWidthClass,
  directionsEmbedUrl,
  directionsLinkUrl,
  formatDistance,
  kakaoDirectionsUrl,
  kakaoToUrl,
  toGuideHistory,
  roundCoord,
  formatMinutes,
  filterProducts,
  filterShops,
  hasFullTaste,
  orPending,
  radarPoint,
} from "./pure";

const product = (id: string, series: "꽃술" | "푸드페어링", flower: string | null, situation: string[], story: string) =>
  ({ id, series, name: id, tags: { flower, season: null, situation, story }, poem: "", headline: "" }) as NoteProductSummary;

const PRODUCTS = [
  product("yuchae", "꽃술", "유채", ["선물용"], "자연"),
  product("memil", "꽃술", "메밀", ["식사 자리"], "신화"),
  product("badayu", "푸드페어링", null, ["식사 자리"], "사람"),
];

describe("제품 필터", () => {
  it("필터가 없으면 전부", () => expect(filterProducts(PRODUCTS, null)).toHaveLength(3));
  it("꽃 · 음식 · 상황 · 이야기", () => {
    expect(filterProducts(PRODUCTS, { axis: "flower", value: "메밀" }).map((p) => p.id)).toEqual(["memil"]);
    expect(filterProducts(PRODUCTS, { axis: "food", value: "푸드페어링" }).map((p) => p.id)).toEqual(["badayu"]);
    expect(filterProducts(PRODUCTS, { axis: "situation", value: "식사 자리" })).toHaveLength(2);
    expect(filterProducts(PRODUCTS, { axis: "story", value: "자연" }).map((p) => p.id)).toEqual(["yuchae"]);
  });
});

describe("기업 확인 전 값", () => {
  it("값이 없으면 자리표시", () => {
    expect(orPending(null)).toBe("[기업 확인 중]");
    expect(orPending("16%")).toBe("16%");
  });
  it("맛 다섯 값이 다 있어야 다각형을 그린다", () => {
    expect(hasFullTaste({ sweet: null, sour: null, aroma: null, body: null, finish: null })).toBe(false);
    expect(hasFullTaste({ sweet: 1, sour: 2, aroma: 3, body: 4, finish: null })).toBe(false);
    expect(hasFullTaste({ sweet: 1, sour: 2, aroma: 3, body: 4, finish: 0 })).toBe(true);
  });
  it("첫 축은 정위쪽", () => {
    expect(radarPoint(0, 5, 50, 100)).toEqual([100, 50]);
  });
});

describe("판매처 필터", () => {
  const shop = (id: string, region: string, type: string) => ({ id, region, type }) as NoteShop;
  const shops = [shop("a", "동부", "양조장 직접 방문"), shop("b", "제주시", "특산품 판매점")];
  it("지역 · 유형을 함께 거른다", () => {
    expect(filterShops(shops, null, null)).toHaveLength(2);
    expect(filterShops(shops, "동부", null).map((s) => s.id)).toEqual(["a"]);
    expect(filterShops(shops, "동부", "특산품 판매점")).toHaveLength(0);
  });
});

describe("이동 시간", () => {
  it("분을 시간 · 분으로", () => {
    expect(formatMinutes(40)).toBe("40분");
    expect(formatMinutes(60)).toBe("1시간");
    expect(formatMinutes(85)).toBe("1시간 25분");
  });

});

describe("내 위치로 찾기", () => {
  it("위치는 약 100m 단위로 줄인다", () => {
    expect(roundCoord(33.512345)).toBe(33.512);
    expect(roundCoord(126.49159)).toBe(126.492);
  });
  it("거리 글자", () => {
    expect(formatDistance(0.42)).toBe("420m");
    expect(formatDistance(12.34)).toBe("12.3km");
  });
  it("길찾기 주소에 출발 · 도착 좌표", () => {
    const from = { lat: 33.51, lng: 126.49 };
    const to = { lat: 33.4, lng: 126.79 };
    expect(directionsEmbedUrl(from, to)).toBe("https://maps.google.com/maps?saddr=33.51,126.49&daddr=33.4,126.79&output=embed");
    expect(directionsLinkUrl(from, to)).toContain("origin=33.51,126.49&destination=33.4,126.79");
  });

  it("카카오맵 길찾기 주소는 이름을 인코딩해 쉼표가 섞이지 않는다", () => {
    const url = kakaoDirectionsUrl({ name: "내 위치", lat: 33.51, lng: 126.49 }, { name: "술도가, 바당", lat: 33.4, lng: 126.79 });
    expect(url).toBe("https://map.kakao.com/link/from/%EB%82%B4%20%EC%9C%84%EC%B9%98,33.51,126.49/to/%EC%88%A0%EB%8F%84%EA%B0%80%2C%20%EB%B0%94%EB%8B%B9,33.4,126.79");
  });

  it("출발점 없는 카카오맵 길찾기는 도착지만 넣는다", () => {
    expect(kakaoToUrl({ name: "제주샘주", lat: 33.44, lng: 126.33 })).toBe(
      "https://map.kakao.com/link/to/%EC%A0%9C%EC%A3%BC%EC%83%98%EC%A3%BC,33.44,126.33",
    );
  });
});

describe("toGuideHistory", () => {
  it("오류 말풍선은 빼고 최근 6개만, 글은 400자까지 보낸다", () => {
    const messages = [
      ...Array.from({ length: 4 }, (_, i) => ({ role: "user" as const, text: `질문${i}` })),
      { role: "error" as const, text: "서버 오류" },
      { role: "bot" as const, reply: { reply: "가".repeat(500) } },
      { role: "user" as const, text: "거기 체험돼?" },
      { role: "bot" as const, reply: { reply: "네" } },
    ];
    const history = toGuideHistory(messages);
    expect(history).toHaveLength(6);
    expect(history[0]).toEqual({ role: "user", text: "질문1" });
    expect(history.some((h) => h.text === "서버 오류")).toBe(false);
    expect(history[3].text).toHaveLength(400);
    expect(history[5]).toEqual({ role: "bot", text: "네" });
  });
});

describe("dexEntries — 제주 술 도감", () => {
  const drink = (no: number, name: string) => ({ no, id: `sool-${no}`, name, abv: 12, maker: null, photo: null, photo_missing: null, facts: null });
  const cat = (id: string, drinks: ReturnType<typeof drink>[]) =>
    ({ id, name: `${id} 분류`, like: "", profile: null, aroma: null, photo: null, drinks }) as unknown as NoteTasteCategory;
  const categories = [cat("b", [drink(3, "다"), drink(1, "가")]), cat("a", [drink(2, "나")])];

  it("분류를 넘어 번호 순으로 한 줄로 펴고, 분류 이름을 붙입니다", () => {
    const list = dexEntries(categories);
    expect(list.map((d) => d.name)).toEqual(["가", "나", "다"]);
    expect(list[1]).toMatchObject({ categoryId: "a", categoryName: "a 분류" });
  });

  it("분류를 고르면 그 분류의 술만", () => {
    expect(dexEntries(categories, "a").map((d) => d.name)).toEqual(["나"]);
    expect(dexEntries(categories, "없음")).toEqual([]);
  });
});

describe("pageWidthClass — 화면 너비", () => {
  it("도감 · 양조장 여행 · 양조장 이야기(아래 주소 포함)는 넓게", () => {
    expect(pageWidthClass("/products")).toBe("max-w-page");
    expect(pageWidthClass("/products/abc")).toBe("max-w-page");
    expect(pageWidthClass("/trip")).toBe("max-w-page");
    expect(pageWidthClass("/brewery")).toBe("max-w-page");
  });
  it("첫 화면 · 취향 찾기 · 이름만 비슷한 주소는 예전 너비", () => {
    expect(pageWidthClass("/")).toBe("max-w-6xl");
    expect(pageWidthClass("/taste")).toBe("max-w-6xl");
    expect(pageWidthClass("/tripx")).toBe("max-w-6xl");
  });
});
