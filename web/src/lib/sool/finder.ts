// 나만의 술 찾기 — 점수 계산(순수 함수).
// 더술닷컴 'AI 소믈리에'처럼 맛을 0~5 로 고르게 하되, 다른 사이트로 나가지 않고 여기서 계산합니다.
// 각 종류의 맛 값은 그 술 종류의 "일반적인 경향"이며, 특정 제품의 측정값이 아닙니다.

export type TasteKey = "sweet" | "sour" | "aroma" | "body";
export type Taste = Record<TasteKey, number>;

export const TASTE_QUESTIONS: { key: TasteKey; question: string; low: string; high: string }[] = [
  { key: "sweet", question: "원하는 단맛의 정도를 골라 주세요.", low: "담백하게", high: "달콤하게" },
  { key: "sour", question: "새콤한 맛(산미)은 어느 정도가 좋나요?", low: "산미 없이", high: "새콤하게" },
  { key: "aroma", question: "향은 어느 정도로 느끼고 싶나요?", low: "은은하게", high: "진하게" },
  { key: "body", question: "입안에서 느껴지는 무게감은 어떤가요?", low: "가볍게", high: "묵직하게" },
];

export type SoolType = {
  id: string;
  name: string;
  taste: Taste;
  description: string;
  /** 이 종류에 속하는 제주 술 이야기 (제품 추천이 아니라 이야기 소개) */
  jejuStory: string;
  /** 어울리는 자리. 음주를 부추기지 않도록 '식사·선물·여행 기념' 중심으로 적습니다 */
  pairing: string;
};

export const SOOL_TYPES: SoolType[] = [
  {
    id: "takju",
    name: "탁주(막걸리)",
    taste: { sweet: 3, sour: 3, aroma: 2, body: 4 },
    description: "곡물의 단맛과 산미가 어우러지고, 부드럽고 묵직한 질감이 있습니다.",
    jejuStory: "제주에서는 쌀 대신 차조·보리 같은 잡곡으로 빚은 술이 이어져 왔습니다. 오메기술도 맑게 거르기 전에는 탁한 술입니다.",
    pairing: "빙떡·전 같은 제주 음식과 함께하는 식사 자리",
  },
  {
    id: "yakju",
    name: "약주·청주",
    taste: { sweet: 2, sour: 2, aroma: 3, body: 2 },
    description: "맑게 걸러 깔끔하고, 은은한 곡물 향이 오래 남습니다.",
    jejuStory: "오메기술을 맑게 걸러 낸 '오메기 맑은술'이 대표적입니다.",
    pairing: "담백한 생선·해산물 요리와 함께하는 식사 자리",
  },
  {
    id: "soju",
    name: "증류식 소주",
    taste: { sweet: 1, sour: 0, aroma: 5, body: 3 },
    description: "향이 진하고 도수가 높은 편이라, 적은 양으로 향을 천천히 즐기는 술입니다.",
    jejuStory: "오메기술을 소줏고리 '고소리'로 증류한 고소리술이 제주의 대표 증류주입니다.",
    pairing: "기름진 흑돼지 요리처럼 향이 강한 음식, 또는 제주 여행 기념 선물",
  },
  {
    id: "fruit",
    name: "과실주",
    taste: { sweet: 4, sour: 4, aroma: 4, body: 1 },
    description: "과일 향이 풍부하고 새콤달콤해 전통주가 처음인 사람도 편하게 맛볼 수 있습니다.",
    jejuStory: "제주 감귤처럼 지역 과일을 원료로 빚은 지역특산주를 찾아볼 수 있습니다.",
    pairing: "가벼운 디저트와 함께하는 자리, 제주 과일을 담은 선물",
  },
];

/** 두 맛 사이의 거리(0 이 가장 가깝습니다). 네 항목 차이의 제곱합 */
export function tasteDistance(a: Taste, b: Taste): number {
  return (Object.keys(a) as TasteKey[]).reduce((sum, key) => sum + (a[key] - b[key]) ** 2, 0);
}

/** 가장 먼 경우(모든 항목이 0과 5)의 거리. 일치율(%)을 계산할 때 씁니다 */
const MAX_DISTANCE = 4 * 5 ** 2;

export type FinderResult = SoolType & { match: number };

/** 고른 맛과 가까운 순서로 술 종류를 돌려줍니다. match 는 0~100 일치율입니다 */
export function rankSoolTypes(answer: Taste, types: SoolType[] = SOOL_TYPES): FinderResult[] {
  return types
    .map((type) => ({
      ...type,
      match: Math.round((1 - tasteDistance(answer, type.taste) / MAX_DISTANCE) * 100),
    }))
    .sort((a, b) => b.match - a.match);
}
