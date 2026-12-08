// 「제주 술 이야기 노트」 화면의 순수 함수. 화면 없이 테스트합니다.
import type { NoteDrink, NoteProductSummary, NoteShop, NoteTasteAxis, NoteTasteCategory } from "@/lib/types";

/** 기업 확인 전인 값을 화면에 보여 줄 글자 */
export const PENDING = "[기업 확인 중]";
export const orPending = (value: string | null | undefined) =>
  value ? value : PENDING;

// ── ① 필터형 목록 ──
export type ProductFilter = { axis: string; value: string } | null;

/** 꽃 / 음식(푸드페어링) / 상황 / 이야기 태그로 제품을 거릅니다. 필터가 없으면 전부 */
export function filterProducts(
  products: NoteProductSummary[],
  filter: ProductFilter,
): NoteProductSummary[] {
  if (!filter) return products;
  return products.filter((p) => {
    switch (filter.axis) {
      case "flower":
        return p.tags.flower === filter.value;
      case "food":
        return p.series === "푸드페어링";
      case "situation":
        return p.tags.situation.includes(filter.value);
      case "story":
        return p.tags.story === filter.value;
      default:
        return true;
    }
  });
}

// ── ② 맛 프로필 레이더 차트 ──
export const TASTE_AXES: { key: NoteTasteAxis; label: string }[] = [
  { key: "sweet", label: "단맛" },
  { key: "sour", label: "산미" },
  { key: "aroma", label: "향 강도" },
  { key: "body", label: "바디감" },
  { key: "finish", label: "여운" },
];

/** 축 i 방향(위에서 시계 방향)으로 반지름 r 인 점. 0~5 값을 r 로 바꿔 넣으면 다각형 꼭짓점이 됩니다 */
export function radarPoint(
  index: number,
  count: number,
  r: number,
  center: number,
): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
  return [
    Math.round((center + r * Math.cos(angle)) * 10) / 10,
    Math.round((center + r * Math.sin(angle)) * 10) / 10,
  ];
}

/** 다섯 값이 모두 있어야 다각형을 그립니다(일부만 있으면 모양이 틀리게 보이므로 그리지 않음) */
export function hasFullTaste(
  taste: Record<NoteTasteAxis, number | null>,
): boolean {
  return TASTE_AXES.every(({ key }) => typeof taste[key] === "number");
}

// ── ③ 판매처 필터 ──
export function filterShops(
  shops: NoteShop[],
  region: string | null,
  type: string | null,
): NoteShop[] {
  return shops.filter(
    (s) => (!region || s.region === region) && (!type || s.type === type),
  );
}

// ── ⑤ 양조장 여행 ──
/** 분 → "1시간 25분" / "40분" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
}

// ── 내 위치 (판매처 · 양조장 여행 함께 씀) ──
/** 위치를 소수 셋째 자리(약 100m)로 줄입니다 — 가까운 곳을 고르기엔 충분하고, 정확한 위치는 서버로 보내지 않기 위해 */
export function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** 거리 글자: 1km 미만은 m, 그 이상은 km (소수 한 자리) */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

/** 출발점 → 양조장 길찾기를 보여 주는 화면 안 지도(iframe) 주소 */
export function directionsEmbedUrl(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): string {
  return `https://maps.google.com/maps?saddr=${from.lat},${from.lng}&daddr=${to.lat},${to.lng}&output=embed`;
}

/** 새 창에서 여는 길찾기(구글 지도) 주소 */
export function directionsLinkUrl(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}`;
}

/** 새 창에서 여는 길찾기(카카오맵) 주소 — 키 없이 쓰는 공개 링크라 화면 어디서나 씁니다 */
export function kakaoDirectionsUrl(
  from: { name: string; lat: number; lng: number },
  to: { name: string; lat: number; lng: number },
): string {
  const point = (p: { name: string; lat: number; lng: number }) =>
    `${encodeURIComponent(p.name)},${p.lat},${p.lng}`;
  return `https://map.kakao.com/link/from/${point(from)}/to/${point(to)}`;
}

/** 출발점을 모를 때의 길찾기(카카오맵) — 도착지만 정하면 카카오맵이 내 위치에서 출발하게 합니다 */
export function kakaoToUrl(to: {
  name: string;
  lat: number;
  lng: number;
}): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(to.name)},${to.lat},${to.lng}`;
}

/** 챗봇에 함께 보낼 앞 대화 — 질문과 답 글만, 최근 6개(서버 한도), 글은 400자까지 */
export function toGuideHistory(
  messages: (
    | { role: "user"; text: string }
    | { role: "bot"; reply: { reply: string } }
    | { role: "error"; text: string }
  )[],
): { role: "user" | "bot"; text: string }[] {
  const turns: { role: "user" | "bot"; text: string }[] = [];
  for (const m of messages) {
    if (m.role === "user") turns.push({ role: "user", text: m.text });
    else if (m.role === "bot") turns.push({ role: "bot", text: m.reply.reply });
  }
  return turns
    .slice(-6)
    .map((turn) => ({ ...turn, text: turn.text.slice(0, 400) }));
}

// ── ② 제주 술 도감 ──
export type DexEntry = NoteDrink & { categoryId: string; categoryName: string };

/** 취향 분류마다 나뉜 술을 한 줄로 펴서 번호(no) 순으로. categoryId 를 주면 그 분류만 */
export function dexEntries(categories: NoteTasteCategory[], categoryId: string | null = null): DexEntry[] {
  return categories
    .filter((c) => categoryId === null || c.id === categoryId)
    .flatMap((c) => c.drinks.map((d) => ({ ...d, categoryId: c.id, categoryName: c.name })))
    .sort((a, b) => a.no - b.no);
}

// ── 화면 너비 ──
/** 넓게(1440px) 보여 줄 화면. 사진 카드 · 지도가 많은 곳만 넓히고, 첫 화면 · 취향 찾기 등은 예전 너비(1152px)로 둡니다 */
export const WIDE_PAGES = ["/products", "/trip", "/brewery"];

/** 주소에 맞는 최대 너비 class. 머리줄 · 본문 · 아래쪽이 같은 값을 써서 줄이 맞습니다 */
export function pageWidthClass(pathname: string): "max-w-page" | "max-w-6xl" {
  return WIDE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ? "max-w-page" : "max-w-6xl";
}

// ── ① 취향 찾기: 같은 이름의 술 구분 ──
/** 이름이 두 번 이상 나오는 술 이름들. 오메기술(13% · 15%)처럼 같은 이름은 양조장 이름을 붙여 구분합니다 */
export function duplicateNames(names: string[]): Set<string> {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const name of names) (seen.has(name) ? dup : seen).add(name);
  return dup;
}

/** 같은 이름이 있는 술이면 "이름 · 양조장", 아니면 이름만 */
export function drinkLabel(drink: { name: string; maker: string | null }, dup: Set<string>): string {
  return dup.has(drink.name) && drink.maker ? `${drink.name} · ${drink.maker}` : drink.name;
}

// ── ① 취향 결과 공유 카드 ──
/** 막대 길이(%) — 0~5 값을 0~100% 로. 범위 밖 값은 끝으로 붙입니다 */
export function axisPercent(value: number, max = 5): number {
  return Math.round((Math.min(Math.max(value, 0), max) / max) * 100);
}

/** 내려받을 카드 파일 이름. 파일 이름에 못 쓰는 글자는 빼고 공백은 '-' 로 */
export function shareCardFileName(drinkName: string): string {
  const safe = drinkName.replace(/[\/:*?"<>|]/g, "").trim().replace(/\s+/g, "-");
  return `jeju-sool-${safe || "card"}.png`;
}
