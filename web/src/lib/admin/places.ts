// '양조장 · 명소' 구역의 거르기. 화면 없이 테스트합니다.

/** 관리자가 고칠 수 있는 칸의 화면 이름(서버 services/note_edits.FIELDS 와 같게) */
export const FIELD_LABELS: Record<string, string> = {
  phone: "전화번호",
  phone_checked: "전화번호 확인",
  address: "주소",
  area: "지역",
  note: "소개",
  intro: "소개",
  lat: "위도",
  lng: "경도",
};

type Place = { section: string; name: string; area: string; address: string; description: string; problems: string[] };

/** 구역(양조장 · 판매처 · 명소) · 검색어(이름 · 지역 · 주소 · 설명) · '손볼 곳만'으로 거릅니다 */
export function filterPlaces<T extends Place>(items: T[], query: string, section: string | null, onlyProblems: boolean): T[] {
  const q = query.trim().toLowerCase();
  return items.filter(
    (p) =>
      (!section || p.section === section) &&
      (!onlyProblems || p.problems.length > 0) &&
      (!q || [p.name, p.area, p.address, p.description].some((text) => text.toLowerCase().includes(q))),
  );
}

/** 카카오맵에서 그 좌표를 여는 주소(좌표가 없으면 이름으로 검색) */
export function kakaoMapUrl(name: string, lat: number | null, lng: number | null): string {
  return lat !== null && lng !== null
    ? `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lng}`
    : `https://map.kakao.com/link/search/${encodeURIComponent(name)}`;
}
