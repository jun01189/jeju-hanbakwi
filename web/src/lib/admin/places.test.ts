import { describe, expect, it } from "vitest";
import { filterPlaces, kakaoMapUrl } from "./places";

const places = [
  { section: "양조장", name: "제주샘주", area: "제주시 · 애월", address: "애월읍", description: "대표 술: 오메기술", problems: [] },
  { section: "판매처", name: "픽픽", area: "제주시", address: "연동", description: "", problems: ["전화번호 없음"] },
  { section: "명소", name: "용두암", area: "제주시 · 용담", address: "", description: "용의 머리를 닮은 바위", problems: [] },
];

describe("양조장 · 명소 거르기", () => {
  it("구역 · 검색어 · 손볼 곳만으로 거른다", () => {
    expect(filterPlaces(places, "", null, false)).toHaveLength(3);
    expect(filterPlaces(places, "", "명소", false).map((p) => p.name)).toEqual(["용두암"]);
    expect(filterPlaces(places, "애월", null, false).map((p) => p.name)).toEqual(["제주샘주"]);
    expect(filterPlaces(places, "오메기", null, false)).toHaveLength(1);
    expect(filterPlaces(places, "", null, true).map((p) => p.name)).toEqual(["픽픽"]);
  });

  it("좌표가 있으면 그 자리, 없으면 이름으로 카카오맵을 연다", () => {
    expect(kakaoMapUrl("용두암", 33.5, 126.5)).toContain("/link/map/");
    expect(kakaoMapUrl("픽픽", null, null)).toContain("/link/search/");
  });
});
