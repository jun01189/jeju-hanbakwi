import { describe, expect, it } from "vitest";
import type { NoteProductSummary, NoteShop } from "@/lib/types";
import {
  directionsEmbedUrl,
  directionsLinkUrl,
  formatDistance,
  kakaoDirectionsUrl,
  roundCoord,
  formatMinutes,
  routeEmbedUrl,
  bearingDeg,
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

describe("양조장 여행", () => {
  it("로드뷰 카메라 방향: 북 0 · 동 90 · 남 180 · 서 270", () => {
    const here = { lat: 33.4, lng: 126.5 };
    expect(Math.round(bearingDeg(here, { lat: 33.5, lng: 126.5 }))).toBe(0);
    expect(Math.round(bearingDeg(here, { lat: 33.4, lng: 126.6 }))).toBe(90);
    expect(Math.round(bearingDeg(here, { lat: 33.3, lng: 126.5 }))).toBe(180);
    expect(Math.round(bearingDeg(here, { lat: 33.4, lng: 126.4 }))).toBe(270);
  });

  it("분을 시간 · 분으로", () => {
    expect(formatMinutes(40)).toBe("40분");
    expect(formatMinutes(60)).toBe("1시간");
    expect(formatMinutes(85)).toBe("1시간 25분");
  });

  it("지도는 출발지에서 정류장 순서대로", () => {
    const url = routeEmbedUrl([{ lat: 33.5, lng: 126.4 }, { lat: 33.4, lng: 126.3 }, { lat: 33.3, lng: 126.2 }]);
    expect(url).toBe("https://maps.google.com/maps?saddr=33.5,126.4&daddr=33.4,126.3+to:33.3,126.2&output=embed");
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
});
