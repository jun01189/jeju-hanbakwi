// 관리자 화면의 구역 목록. 새 관리 기능을 더할 때는 여기에 한 줄을 더하고,
// AdminView 의 SECTION_VIEWS 에 그 구역을 그리는 부품을 이어 주면 됩니다.
// needsDb: 서버가 DB(Supabase)에 연결돼야 쓸 수 있는 구역. 연결 전에는 '준비 중'으로 보여 줍니다.

export type AdminSectionId = "overview" | "assistant" | "places" | "users" | "ai-usage";

export type AdminSection = { id: AdminSectionId; label: string; description: string; needsDb: boolean };

export const ADMIN_SECTIONS: AdminSection[] = [
  { id: "overview", label: "상태판", description: "서버 연결 상태, 자료 수, 손봐야 할 곳", needsDb: false },
  { id: "assistant", label: "AI 도우미", description: "손볼 곳 정리 · 전화번호 같은 자료 고치기(적용을 눌러야 저장)", needsDb: false },
  { id: "places", label: "양조장 · 명소", description: "사이트에 보이는 양조장 · 판매처 · 명소와 손볼 점", needsDb: false },
  { id: "users", label: "사용자 관리", description: "회원 찾기 · 이용 정지 · 정지 풀기", needsDb: true },
  { id: "ai-usage", label: "AI 사용량", description: "기간별 요청 · 토큰 · 많이 쓴 사용자", needsDb: true },
];

/** 손봐야 할 곳을 구역(술 · 양조장 …)별로 셉니다. 상태판의 거르기 칩에 씁니다 */
export function countBySection(issues: { section: string }[]): { section: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const found of issues) counts.set(found.section, (counts.get(found.section) ?? 0) + 1);
  return [...counts].map(([section, count]) => ({ section, count }));
}

/** 검색어(이름 · 문제)와 구역으로 거릅니다 */
export function filterIssues<T extends { section: string; name: string; problem: string }>(
  issues: T[],
  query: string,
  section: string | null,
): T[] {
  const q = query.trim().toLowerCase();
  return issues.filter(
    (found) =>
      (!section || found.section === section) &&
      (!q || found.name.toLowerCase().includes(q) || found.problem.toLowerCase().includes(q)),
  );
}
