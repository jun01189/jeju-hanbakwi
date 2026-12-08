// 서비스 이름과 문구를 한 곳에 모았습니다. 브랜드를 바꾸려면 여기만 고치세요.
export const BRAND = {
  name: "제주 술 이야기 노트",
  tagline: "제주 이야기로 읽는 전통주",
  description: "제주의 꽃과 신화, 바다 이야기로 전통주를 알고 · 찾고 · 경험하는 학습용 웹사이트입니다.",
  greeting: "제주 술 이야기 노트",
  // 메인 화면에 보이는 만든 사람 이름
  author: "임명준",
};

// 화면 문구(메뉴 이름, 챗봇 문구 등)는 언어마다 달라서 i18n/ko.ts · en.ts · zh.ts 에 있습니다. 여기에는 언어와 상관없는 값만 둡니다.

/** 사이트 메뉴. 이름은 사전의 nav[key] 에서 가져옵니다. 술 사기(판매처)는 '취향으로 찾기' 결과 아래에 있음 */
export const NOTE_MENU = [
  { href: "/taste", key: "taste", adultOnly: true },
  { href: "/products", key: "products", adultOnly: true },
  { href: "/brewery", key: "brewery", adultOnly: false },
  { href: "/trip", key: "trip", adultOnly: true },
] as const;
