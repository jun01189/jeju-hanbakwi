// 「제주 술 이야기 노트」 화면의 순수 함수. 화면 없이 테스트합니다.
import type { NoteProductSummary, NoteShop, NoteTasteAxis } from "@/lib/types";

/** 기업 확인 전인 값을 화면에 보여 줄 글자 */
export const PENDING = "[기업 확인 중]";
export const orPending = (value: string | null | undefined) => (value ? value : PENDING);

// ── ① 필터형 목록 ──
export type ProductFilter = { axis: string; value: string } | null;

/** 꽃 / 음식(푸드페어링) / 상황 / 이야기 태그로 제품을 거릅니다. 필터가 없으면 전부 */
export function filterProducts(products: NoteProductSummary[], filter: ProductFilter): NoteProductSummary[] {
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
export function radarPoint(index: number, count: number, r: number, center: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
  return [Math.round((center + r * Math.cos(angle)) * 10) / 10, Math.round((center + r * Math.sin(angle)) * 10) / 10];
}

/** 다섯 값이 모두 있어야 다각형을 그립니다(일부만 있으면 모양이 틀리게 보이므로 그리지 않음) */
export function hasFullTaste(taste: Record<NoteTasteAxis, number | null>): boolean {
  return TASTE_AXES.every(({ key }) => typeof taste[key] === "number");
}

// ── ③ 판매처 필터 ──
export function filterShops(shops: NoteShop[], region: string | null, type: string | null): NoteShop[] {
  return shops.filter((s) => (!region || s.region === region) && (!type || s.type === type));
}

// ── ⑤ 양조장 여행 ──
/** 한 점에서 다른 점을 바라보는 방향(북쪽 0도, 시계 방향). 로드뷰 카메라를 양조장 쪽으로 돌릴 때 씁니다 */
export function bearingDeg(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const y = Math.sin((to.lng - from.lng) * rad) * Math.cos(to.lat * rad);
  const x = Math.cos(from.lat * rad) * Math.sin(to.lat * rad) - Math.sin(from.lat * rad) * Math.cos(to.lat * rad) * Math.cos((to.lng - from.lng) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

/** 분 → "1시간 25분" / "40분" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
}

/** 출발지 → 정류장들을 차례로 잇는 구글 지도(카카오 지도를 못 불러올 때 대신 씀) */
export function routeEmbedUrl(points: { lat: number; lng: number }[]): string {
  const [first, ...rest] = points.map((p) => `${p.lat},${p.lng}`);
  const daddr = rest.length ? `&daddr=${rest.join("+to:")}` : "";
  return `https://maps.google.com/maps?saddr=${first ?? "33.38,126.55"}${daddr}&output=embed`;
}

// ── 내 위치로 찾기 ──
/** 위치를 소수 셋째 자리(약 100m)로 줄입니다 — 가까운 곳을 고르기엔 충분하고, 정확한 위치는 서버로 보내지 않기 위해 */
export function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** 거리 글자: 1km 미만은 m, 그 이상은 km (소수 한 자리) */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

/** 출발점 → 양조장 길찾기를 보여 주는 화면 안 지도(iframe) 주소 */
export function directionsEmbedUrl(from: { lat: number; lng: number }, to: { lat: number; lng: number }): string {
  return `https://maps.google.com/maps?saddr=${from.lat},${from.lng}&daddr=${to.lat},${to.lng}&output=embed`;
}

/** 새 창에서 여는 길찾기(구글 지도) 주소 */
export function directionsLinkUrl(from: { lat: number; lng: number }, to: { lat: number; lng: number }): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}`;
}

/** 새 창에서 여는 길찾기(카카오맵) 주소 — 키 없이 쓰는 공개 링크라 화면 어디서나 씁니다 */
export function kakaoDirectionsUrl(
  from: { name: string; lat: number; lng: number },
  to: { name: string; lat: number; lng: number },
): string {
  const point = (p: { name: string; lat: number; lng: number }) => `${encodeURIComponent(p.name)},${p.lat},${p.lng}`;
  return `https://map.kakao.com/link/from/${point(from)}/to/${point(to)}`;
}
