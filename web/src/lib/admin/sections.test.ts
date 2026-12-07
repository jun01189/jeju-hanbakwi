import { describe, expect, it } from "vitest";
import { ADMIN_SECTIONS, countBySection, filterIssues } from "./sections";

const issues = [
  { section: "판매처", name: "픽픽", problem: "전화번호 없음" },
  { section: "판매처", name: "낭만와인샵", problem: "전화번호 없음" },
  { section: "술", name: "니모메", problem: "사진 없음" },
];

describe("관리자 구역", () => {
  it("상태판이 맨 앞이고 DB 없이도 열린다", () => {
    expect(ADMIN_SECTIONS[0]).toMatchObject({ id: "overview", needsDb: false });
    expect(new Set(ADMIN_SECTIONS.map((s) => s.id)).size).toBe(ADMIN_SECTIONS.length);
  });

  it("손봐야 할 곳을 구역별로 센다", () => {
    expect(countBySection(issues)).toEqual([
      { section: "판매처", count: 2 },
      { section: "술", count: 1 },
    ]);
  });

  it("검색어와 구역으로 거른다", () => {
    expect(filterIssues(issues, "", null)).toHaveLength(3);
    expect(filterIssues(issues, "", "술")).toHaveLength(1);
    expect(filterIssues(issues, "픽", null).map((i) => i.name)).toEqual(["픽픽"]);
    expect(filterIssues(issues, "사진", "판매처")).toEqual([]);
  });
});
