// 서비스 이름과 문구를 한 곳에 모았습니다. 브랜드를 바꾸려면 여기만 고치세요.
export const BRAND = {
  name: "제주 술 이야기 노트",
  tagline: "제주 이야기로 읽는 전통주",
  description: "제주의 꽃과 신화, 바다 이야기로 전통주를 알고 · 찾고 · 경험하는 학습용 웹사이트입니다.",
  greeting: "제주 술 이야기 노트",
  // 메인 화면에 보이는 만든 사람 이름
  author: "이상용",
};

/** 기획안 6-1 사이트 구조의 다섯 메뉴 */
export const NOTE_MENU = [
  { href: "/taste", label: "취향으로 찾기", short: "① 취향", adultOnly: true },
  { href: "/products", label: "맛 프로필", short: "② 맛", adultOnly: true },
  { href: "/where", label: "내 위치로 찾기", short: "③ 내 위치", adultOnly: true },
  { href: "/brewery", label: "양조장 이야기", short: "④ 양조장", adultOnly: false },
  { href: "/trip", label: "양조장 여행", short: "⑤ 여행", adultOnly: false },
] as const;
