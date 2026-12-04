// 서비스 이름과 문구를 한 곳에 모았습니다. 브랜드를 바꾸려면 여기만 고치세요.
export const BRAND = {
  name: "제주 술 이야기 노트",
  tagline: "제주 이야기로 읽는 전통주",
  description: "제주의 꽃과 신화, 바다 이야기로 전통주를 알고 · 찾고 · 경험하는 학습용 웹사이트입니다.",
  greeting: "제주 술 이야기 노트",
  // 메인 화면에 보이는 만든 사람 이름
  author: "임명준",
};

/** 사이트 메뉴. '내 위치로 찾기'는 없애고, 술 사기(판매처)는 '취향으로 찾기' 결과 아래로 옮김 */
export const NOTE_MENU = [
  { href: "/taste", label: "취향으로 찾기", short: "① 취향", adultOnly: true },
  { href: "/products", label: "제주 술 도감", short: "② 도감", adultOnly: true },
  { href: "/brewery", label: "양조장 이야기", short: "③ 양조장", adultOnly: false },
  { href: "/trip", label: "양조장 여행", short: "④ 여행", adultOnly: true },
] as const;

/** 술길 안내 챗봇(모든 화면 오른쪽 아래 버튼) 문구 */
export const GUIDE = {
  name: "술길 안내",
  subtitle: "양조장 · 구매처 · 체험을 노트 자료로 답해요",
  placeholder: "예: 맑은바당 서귀포 근처에서 살 수 있어?",
  locate: "내 위치 쓰기",
  located: "내 위치 쓰는 중",
} as const;
