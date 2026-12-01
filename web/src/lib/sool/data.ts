// 제주 전통주 화면에서 쓰는 고정 데이터.
// 이 브랜치에는 서버(api)가 없어 화면 안에 둡니다. 서버가 생기면 이 내용을 서버로 옮깁니다.
// 주소·일정은 공개 자료(보도자료·기사)에서 확인한 것만 적고, 확인하지 못한 값은 null 로 둡니다.
// 화면은 null 을 "확인 필요"로 보여 줍니다. 값을 짐작해서 채우지 않습니다.

/** 화면 맨 아래에 항상 붙는 문구 */
export const SOOL_NOTICE = {
  learning: "학습용 결과물(공식 안내 아님)",
  health:
    "지나친 음주는 건강을 해칩니다. 임신 중 음주는 태아의 건강을 해칠 수 있으며, 청소년 음주는 성장과 뇌 발달을 저해합니다. 음주 후에는 운전하지 마세요.",
  adult: "이 화면의 술 정보는 만 19세 이상 성인을 위한 안내입니다.",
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

// ── 1. 전통주 정의 ─────────────────────────────────────────────

/** 「전통주 등의 산업진흥에 관한 법률」이 정한 전통주의 두 갈래 */
export const SOOL_DEFINITION = [
  {
    title: "민속주",
    body: "국가나 시·도가 지정한 무형문화재 보유자, 또는 정부가 지정한 식품명인이 전통 방식으로 빚은 술입니다.",
  },
  {
    title: "지역특산주",
    body: "농업경영체(농업인·농업법인)가 직접 생산하거나 그 지역에서 난 농산물을 주원료로 빚은 술입니다.",
  },
];

export const SOOL_DEFINITION_SOURCE = {
  label: "국가법령정보센터 「전통주 등의 산업진흥에 관한 법률」",
  url: "https://www.law.go.kr/법령/전통주등의산업진흥에관한법률",
};

/** 전통주를 만드는 방식에 따른 종류. 맛 설명은 그 종류의 일반적인 경향입니다. */
export const SOOL_KINDS = [
  { name: "탁주(막걸리)", body: "쌀·잡곡을 발효해 거르지 않거나 거칠게 걸러 뿌옇습니다. 곡물의 단맛과 산미가 함께 납니다." },
  { name: "약주·청주", body: "발효한 술을 맑게 걸러 낸 술입니다. 깔끔하고 은은한 곡물 향이 납니다." },
  { name: "증류식 소주", body: "발효한 술을 끓여 증류한 술입니다. 향이 진하고 도수가 높은 편입니다." },
  { name: "과실주", body: "과일을 발효해 만든 술입니다. 과일의 향과 새콤달콤한 맛이 살아 있습니다." },
];

/** 제주 술 이야기. 고려 시대 증류주 전래 이야기는 탐라아라길 과제 소개 영상의 설명을 따랐습니다. */
export const JEJU_SOOL_STORY = [
  {
    title: "오메기술",
    body: "물이 귀하고 논이 적은 제주에서 쌀 대신 차조로 빚은 술입니다. 차조 반죽을 도넛 모양 떡(오메기떡)으로 만들어 누룩과 함께 발효합니다.",
  },
  {
    title: "고소리술",
    body: "오메기술을 '고소리'라 부르는 제주 소줏고리로 증류한 술입니다. 제주의 대표적인 증류식 소주입니다.",
  },
  {
    title: "고려 시대 증류주의 길",
    body: "증류주가 고려 시대에 처음 전해진 세 곳 중 하나가 제주라고 전해집니다. 탐라아라길이라는 이름의 '아락'도 전통 증류소주를 뜻합니다.",
  },
];

// ── 2. 축제·행사 ─────────────────────────────────────────────

export type SoolEvent = {
  id: string;
  name: string;
  /** 화면에 그대로 보여 줄 기간 문구 */
  period: string;
  /** 진행 여부를 계산할 때 쓰는 마지막 날 (YYYY-MM-DD). 모르면 null */
  endDate: string | null;
  place: string;
  summary: string;
  source: { label: string; url: string };
};

export const SOOL_EVENTS: SoolEvent[] = [
  {
    id: "woorisool-2026",
    name: "2026 대한민국 우리술 대축제",
    period: "2026.11.13 ~ 11.15",
    endDate: "2026-11-15",
    place: "서울 양재동 aT센터",
    summary: "농림축산식품부가 여는 전국 단위 우리술 행사입니다. 전국 양조장이 참여해 우리술과 음식의 페어링을 소개했습니다.",
    source: { label: "농림축산식품부 보도자료", url: "https://www.mafra.go.kr/bbs/home/792/582180/artclView.do" },
  },
  {
    id: "visit-brewery-tour-2026",
    name: "찾아가는 양조장 미식관광 투어",
    period: "2026년 하반기 (권역별 순차 운영)",
    endDate: null,
    place: "전국 '찾아가는 양조장' (제주 포함)",
    summary: "정부가 선정한 '찾아가는 양조장'을 묶어 견학·체험과 지역 음식을 함께 즐기는 권역별 투어 코스입니다.",
    source: { label: "뉴시스 기사", url: "https://www.newsis.com/view/NISX20260728_0003726672" },
  },
  {
    id: "jfwf-2026",
    name: "제주푸드앤와인페스티벌 2026",
    period: "2026.05.23 ~ 06.13",
    endDate: "2026-06-13",
    place: "제주 일대",
    summary: "제주 식재료와 음식을 주제로 한 미식 축제입니다. 전통주만 다루는 행사는 아니지만 제주 음식과 술의 페어링을 경험할 수 있습니다.",
    source: { label: "위키트리 기사", url: "https://www.wikitree.co.kr/articles/1135571" },
  },
];

// ── 3·4. 판매처와 양조장 ───────────────────────────────────────

export type SoolPlace = {
  id: string;
  name: string;
  /** 지도 검색과 지도 미리 보기에 쓰는 주소. 모르면 null (이때는 이름으로 검색) */
  address: string | null;
  phone: string | null;
  tags: string[];
  summary: string;
  /** 확인하지 못한 점을 화면에 그대로 알려 줍니다 */
  caution?: string;
  /** url 이 null 이면 링크 없이 출처 이름만 보여 줍니다 */
  source: { label: string; url: string | null };
};

export const SOOL_SHOPS: SoolPlace[] = [
  {
    id: "jeju-hanjan",
    name: "제주한잔 (한화리조트 제주)",
    address: null,
    phone: null,
    tags: ["전통주 매장", "제주 양조장 15곳"],
    summary: "제주 양조장 15곳의 전통주 30여 종을 한곳에서 살 수 있는 매장입니다. 술 빚기 체험과 강의도 열린다고 소개되었습니다.",
    caution: "정확한 주소와 운영시간은 매장에 확인해 주세요.",
    source: { label: "인사이트 기사 (2026-08-06)", url: "https://www.insight.co.kr/news/445193" },
  },
  {
    id: "jeju-saemju-shop",
    name: "제주샘주 양조장 판매장",
    address: "제주특별자치도 제주시 애월읍 애원로 283",
    phone: "064-799-4225",
    tags: ["양조장 직접 구매", "오메기술", "고소리술"],
    summary: "양조장에서 직접 빚은 술을 살 수 있습니다. 견학·체험도 함께 운영합니다.",
    caution: "판매 시간과 휴무일은 방문 전 전화로 확인해 주세요.",
    source: { label: "한국관광 정보 (ktriptips)", url: "https://www.ktriptips.com/kor/tourspot/2554570" },
  },
  {
    id: "jeju-sool-house-shop",
    name: "제주고소리술익는집 판매장",
    address: "제주특별자치도 서귀포시 표선면 중산간동로 4726",
    phone: null,
    tags: ["양조장 직접 구매", "오메기맑은술", "고소리술"],
    summary: "오메기맑은술과 고소리술을 빚는 양조장에서 직접 살 수 있습니다.",
    caution: "판매 시간과 휴무일은 방문 전 양조장에 확인해 주세요.",
    source: { label: "wanderlog 장소 정보", url: "https://wanderlog.com/place/details/4657791" },
  },
];

export const SOOL_BREWERIES: SoolPlace[] = [
  {
    id: "jeju-saemju",
    name: "제주샘주",
    address: "제주특별자치도 제주시 애월읍 애원로 283",
    phone: "064-799-4225",
    tags: ["찾아가는 양조장", "견학·체험", "제주시 서부"],
    summary: "오메기술과 고소리술을 빚는 양조장입니다. 술이 만들어지는 과정을 보고 체험 프로그램에 참여할 수 있습니다.",
    caution: "체험은 10인 이상 단체 예약 기준으로 안내되어 있습니다. 개인 방문은 전화로 확인해 주세요.",
    source: { label: "한국관광 정보 (ktriptips)", url: "https://www.ktriptips.com/kor/tourspot/2554570" },
  },
  {
    id: "jeju-gosori",
    name: "제주고소리술익는집",
    address: "제주특별자치도 서귀포시 표선면 중산간동로 4726",
    phone: null,
    tags: ["찾아가는 양조장", "문화·예술공간 지원(2024)", "서귀포 동부"],
    summary: "제주의 전통 증류주 고소리술과 오메기맑은술을 빚는 양조장입니다. 2024년 '찾아가는 양조장 문화·예술공간 활성화 지원' 양조장으로 선정되었습니다.",
    caution: "대중교통으로 가기 다소 불편하다는 후기가 있습니다. 방문 전 교통편을 미리 확인해 주세요.",
    source: { label: "더술닷컴 정책지원사업 공지", url: "https://thesool.com/front/home/M000000000/index.do" },
  },
  {
    id: "tamra-aragil",
    name: "탐라아라길 농업회사법인(주)",
    address: null,
    phone: null,
    tags: ["꽃술", "푸드페어링", "제주시 구좌읍"],
    summary: "제주 전통주와 제주 특산품을 만드는 양조장입니다. 동백꽃·유채꽃·메밀꽃 꽃술과 제주 음식에 어울리는 술을 소개합니다.",
    caution: "과제 소개 영상 기준 주류 제조면허를 진행 중이었습니다. 상세 주소·방문 가능 여부는 기업 확인 후 적습니다.",
    source: { label: "탐라아라길 기업 과제 소개 영상", url: null },
  },
];

/** 이름만 알고 주소를 모를 때 검색어로 쓸 문구 */
export function placeQuery(place: SoolPlace): string {
  return place.address ?? `제주 ${place.name}`;
}
