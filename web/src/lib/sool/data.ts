// 제주 전통주 화면에서 화면 쪽에만 두는 것들.
// 술·장소·행사 자료는 서버(GET /sool …)에서 받아 옵니다. 여기에는 메뉴, 표시 글자, 서버가 꺼졌을 때의 안내만 둡니다.
import type { SoolEventStatus, SoolNotice, SoolPlace } from "@/lib/types";

/** 서버에 닿지 못해도 술 화면에서 빠지면 안 되는 안내. 서버가 주는 글이 있으면 그것을 씁니다 */
export const FALLBACK_NOTICE: SoolNotice = {
  learning: "학습용 결과물(공식 안내 아님)",
  adult: "이 화면의 술 정보는 만 19세 이상 성인을 위한 안내입니다.",
  health: "지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요.",
};

/** 상단 메뉴. 더술닷컴의 메뉴 묶음(우리술 소개 · 대축제 · 양조장 · 우리술 찾기)을 참고했습니다. */
export const SOOL_MENU = [
  { href: "/sool", label: "홈" },
  { href: "/sool/about", label: "전통주란" },
  { href: "/sool/festivals", label: "축제·행사" },
  { href: "/sool/shops", label: "판매처" },
  { href: "/sool/breweries", label: "양조장 지도" },
  { href: "/sool/finder", label: "나만의 술 찾기" },
] as const;

export const EVENT_STATUS_LABEL: Record<SoolEventStatus, string> = {
  upcoming: "진행 중·예정",
  ended: "종료",
  unknown: "일정 확인 필요",
};

/** 지도 검색어. 주소를 모르면 이름으로 검색합니다 */
export function placeQuery(place: Pick<SoolPlace, "address" | "name">): string {
  return place.address ?? `제주 ${place.name}`;
}
