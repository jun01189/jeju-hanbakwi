// 서버(api) 응답 모양. docs/api.md 와 같게 맞춥니다.

export type Spot = {
  id: number;
  title: string;
  category: string;
  area: string;
  address: string | null;
  image_url: string | null;
  image_credit: string | null;
  one_liner: string | null;
  theme_tags: string[];
  indoor: boolean;
};

export type SpotList = {
  items: Spot[];
  next_cursor: number | null;
  total: number;
  size: number;
};

/** GET /status — 무엇이 연결됐는지 "있다/없다"만 알려 줍니다 */
export type ServerStatus = {
  database: "ok" | "error";
  spots: number | null;
  ai: "ai" | "rule";
  login: "on" | "off";
  photos: number;
  kakao?: "on" | "off"; // 카카오 REST 키가 있는지(관리자 도우미의 전화번호 찾기)
};

// ── 관리자 (/admin) ── docs/api.md 의 "관리자" 와 같게 맞춥니다
export type AdminIssue = { section: string; item_id: string; name: string; problem: string };
export type AdminOverview = {
  system: ServerStatus;
  admins: number;
  counts: { label: string; value: number }[];
  issues: AdminIssue[];
};

/** GET /admin/places 의 한 곳 — 사이트에 실제로 보이는 양조장 · 판매처 · 명소(note.json) */
export type AdminPlace = {
  section: string;
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  lat: number | null;
  lng: number | null;
  description: string;
  photo_url: string | null;
  photo_credit: string | null;
  problems: string[];
  edited: string[]; // 관리자가 고친 칸(phone · address …)
};
export type AdminPlaces = { counts: { label: string; value: number }[]; items: AdminPlace[] };

/** 관리자가 고친 칸 하나(DB note_edits). original 은 note.json 의 원래 값 */
export type NoteEdit = {
  section: string;
  id: string;
  name: string;
  field: string;
  field_label: string;
  original: string | number | null;
  value: string | number;
  updated_at: string | null;
};
export type NoteEditInput = { section: string; id: string; field: string; value: string | number };
/** AI 도우미가 제안한 고치기(아직 저장 전) */
export type NoteEditProposal = Omit<NoteEdit, "original" | "updated_at"> & {
  current: string | number | null;
  source: { label: string; url: string | null } | null; // 서버가 찾아온 값의 출처(예: 카카오맵)
};
export type AdminChatTurn = { role: "user" | "bot"; text: string };
export type AdminAssistantReply = {
  mode: "ai" | "rule";
  reply: string;
  edits: NoteEditProposal[];
  notices: string[];
  suggestions: string[];
};

export type AdminUser = {
  id: string;
  email: string | null;
  suspended: boolean;
  created_at: string;
  favorite_count: number;
  trip_count: number;
};
export type AdminUserPage = { items: AdminUser[]; next_cursor: number | null };

export type UsageSummary = {
  requests: number;
  ai_requests: number;
  rule_requests: number;
  user_key_requests: number;
  server_key_requests: number;
  tokens_in: number;
  tokens_out: number;
  tokens_total: number;
  server_tokens_total: number;
};
export type UsageReport = {
  days: number;
  total: UsageSummary;
  today: UsageSummary;
  by_day: (UsageSummary & { date: string })[];
  by_user: (UsageSummary & { user_id: string | null; email: string | null })[] | null;
  truncated: boolean;
};

// ── 제주 전통주 (/sool) ── docs/api.md 의 "제주 전통주" 와 같게 맞춥니다

export type SoolSource = { label: string; url: string | null };
export type SoolNotice = { learning: string; adult: string; health: string };

export type SoolGuide = {
  notice: SoolNotice;
  definition: { title: string; body: string }[];
  definition_source: SoolSource;
  kinds: { name: string; body: string }[];
  stories: { title: string; body: string }[];
};

export type SoolEventStatus = "upcoming" | "ended" | "unknown";

export type SoolEvent = {
  id: string;
  name: string;
  period: string;
  end_date: string | null;
  place: string;
  summary: string;
  source: SoolSource;
  status: SoolEventStatus;
};

export type SoolPlace = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  tags: string[];
  summary: string;
  caution: string | null;
  source: SoolSource;
};

export type TasteKey = "sweet" | "sour" | "aroma" | "body";
export type Taste = Record<TasteKey, number>;

export type SoolQuestion = {
  key: TasteKey;
  question: string;
  low: string;
  high: string;
};

export type SoolFinderResult = {
  id: string;
  name: string;
  taste: Taste;
  description: string;
  jeju_story: string;
  pairing: string;
  match: number;
};

// ── 제주 술 이야기 노트 (/note) ── docs/api.md 의 "제주 술 이야기 노트" 와 같게 맞춥니다

export type NoteNotice = {
  learning: string;
  health: string;
  source: string;
  brand_use: string;
  adult: string;
};
export type NoteHome = {
  notice: NoteNotice;
  hero: { title: string; poem: string[]; poem_note: string };
  /** 첫 화면 '제주 술의 세 갈래' — 탁주 · 약주 · 증류주. examples 는 도감에 있는 술 이름 */
  sool_kinds: { id: string; name: string; label: string; story: string; examples: string[] }[];
};

/** 홈 화면 '제주의 축제' 슬라이드(GET /note/festivals). 지금 · 다가오는 축제만. url 은 공식 안내, photo 는 위키미디어 공용 사진 */
export type NoteFestival = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  /** 서버가 오늘 날짜로 계산: 열리는 중 · 예정. 끝난 축제는 오지 않습니다 */
  status: "now" | "upcoming";
  period: string;
  place: string;
  summary: string;
  url: string;
  photo: { src: string; alt: string; credit: string; source_url: string };
};
export type NoteFestivals = { note: string; source: string; festivals: NoteFestival[] };

export type NoteProductSummary = {
  id: string;
  series: "꽃술" | "푸드페어링";
  name: string;
  tags: {
    flower: string | null;
    season: string | null;
    situation: string[];
    story: string;
  };
  poem: string;
  headline: string;
};

export type NoteTasteAxis = "sweet" | "sour" | "aroma" | "body" | "finish";

export type NoteProductDetail = NoteProductSummary & {
  story: string;
  kind: string | null;
  abv: string | null;
  ingredients: string | null;
  origin: string | null;
  volume: string | null;
  taste: Record<NoteTasteAxis, number | null>;
  notes: { first: string | null; palate: string | null; finish: string | null };
  pairing: string | null;
  serving: {
    temperature: string | null;
    glass: string | null;
    storage: string | null;
  };
  checked_at: string | null;
};

export type NoteQuestion = {
  key: string;
  question: string;
  options: { value: string; label: string }[];
};

// 와인처럼 고르는 취향 찾기 (GET/POST /note/taste)
export type NoteAxisKey = "sweet" | "sour" | "body" | "intensity";
export type NoteFinderProfile = Record<NoteAxisKey, number>;
export type NoteDrinkPhoto = {
  url: string;
  product_id: string;
  product_url: string;
  listed_name: string;
  credit: string;
};
export type NoteDrinkFacts = {
  kind: string | null;
  ingredients: string | null;
  volume: string | null;
};
export type NoteDrink = {
  no: number;
  id: string;
  name: string;
  abv: number | null;
  maker: string | null;
  photo: NoteDrinkPhoto | null; // 이름 · 도수가 맞는 더술닷컴 제품 사진. 없으면 null
  photo_missing: string | null;
  facts: NoteDrinkFacts | null; // 더술닷컴 제품 정보의 종류 · 원재료 · 용량
};
export type NoteCategoryPhoto = {
  url: string;
  alt: string;
  credit: string;
  source: string;
};
export type NoteTasteCategory = {
  id: string;
  name: string;
  like: string;
  profile: NoteFinderProfile | null;
  aroma: string | null;
  photo: NoteCategoryPhoto | null;
  drinks: NoteDrink[];
};
export type NoteTasteInfo = {
  rule: string[];
  axes: { key: NoteAxisKey; label: string; low: string; high: string }[];
  abv_levels: { level: number; label: string; target: number }[];
  aroma_types: string[];
  categories: NoteTasteCategory[];
  note: string;
  photo_note: string;
  drink_photo_note: string;
  filters: { axis: string; label: string; values: string[] }[];
};
export type NoteTasteAnswer = NoteFinderProfile & {
  abv: number;
  aroma: string;
};
export type NoteDrinkMatch = NoteDrink & {
  category_id: string;
  category_name: string;
  category_rank: number;
  match: number; // 분류의 맛 구조 일치율
  abv_fit: string; // "도수 딱 맞음" · "도수 가까움" · "도수 차이 있음" · "도수 미확인"
};
export type NoteTasteResult = {
  category: Omit<NoteTasteCategory, "drinks"> & {
    profile: NoteFinderProfile;
    aroma: string;
  };
  category_match: number;
  ranking: { id: string; name: string; match: number }[];
  drinks: NoteDrinkMatch[];
  rule: string[];
  note: string;
  photo_note: string;
  drink_photo_note: string;
};

export type NoteSource = { label: string; url: string | null };
export type NoteShop = {
  id: string;
  name: string;
  region: string;
  type: string;
  address: string | null;
  phone: string | null;
  hours: string | null;
  items: string | null;
  checked_at: string | null;
  source: NoteSource;
};
export type NoteShops = {
  official: NoteShop[];
  official_status: string;
  online_notice: string;
  regions: string[];
  types: string[];
  gift: {
    title: string;
    body: string;
    items: string[] | null;
    price: string | null;
  };
  reference_note: string;
  reference: NoteShop[];
};

export type NoteBrewery = {
  name_story: { word: string; meaning: string }[];
  about: string;
  timeline: { era: string; title: string; body: string }[];
  /** url 이 null 이면 아직 영상이 없어 빈 칸('준비 중')으로 보여 줍니다 */
  video: { url: string | null; title: string; note: string };
  process: { step: string; body: string }[];
  process_note: string;
};

export type NoteSpot = Spot & { lat: number | null; lng: number | null };
export type NoteCourse = {
  id: string;
  title: string;
  ip: string;
  poem: string;
  jeju_word: { word: string; meaning: string };
  products: string;
  duration: string;
  stops: { name: string; note: string; spot: NoteSpot | null }[];
};
export type NoteTripInfo = {
  questions: NoteQuestion[];
  notice: string;
  source: NoteSource;
};
export type NoteTripAnswer = {
  style: string;
  companion: string;
  season: string;
};
export type NoteTripResult = {
  best: NoteCourse;
  others: NoteCourse[];
  tip: string;
  notice: string;
};

// 술 사기 — 취향 술을 내 위치 근처에서 살 수 있는 곳 (/note/shops/nearby)
export type NoteStartPoint = {
  id: string;
  label: string;
  lat: number;
  lng: number;
};
export type NoteActivity = "tasting" | "class" | "tour" | "shop";
export type NoteDrinkType = "takju" | "yakju" | "spirit" | "fruit";
/** 제주 양조장 한 곳 (양조장 여행 · 판매처 양조장 직판이 함께 씀) */
export type NoteNearbyPlace = {
  id: string;
  name: string;
  address: string;
  address_note: string | null;
  phone: string;
  lat: number;
  lng: number;
  precision: "building" | "road" | "village";
  area: string;
  visiting: boolean;
  drinks: string[];
  source_label: string;
  source_url: string;
  /** 출처가 있는 방문 정보만. 비어 있으면 화면이 "전화 확인"으로 안내 */
  activities: NoteActivity[];
  closed_days: string[];
  visit_source: { label: string; url: string | null } | null;
};
export type NoteSellerKind = "brewery" | "sool" | "bottle";
export type NoteSeller = {
  id: string;
  name: string;
  kind: NoteSellerKind;
  area: string;
  address: string;
  phone: string | null;
  lat: number;
  lng: number;
  /** 제주 전통주가 있다고 확인된 곳만 true */
  jeju_sool: boolean;
  note: string;
  /** 양조장 직판이면 그곳에서 빚는 술 */
  drinks: string[];
  kakao_url: string | null;
  source: { label: string; url: string | null };
  distance_km: number;
  travel_min: number;
  /** 취향 술 가운데 이곳에서 빚는 술 */
  matched: string[];
  reasons: string[];
};
export type NoteNearbyInfo = {
  start_points: NoteStartPoint[];
  kind_labels: Record<NoteSellerKind, string>;
  notice: string;
  source_note: string;
  privacy: string;
  total: number; // 추천 후보(전통주 가게 · 양조장 직판) 수
  picks: { id: string; name: string; area: string; kind: NoteSellerKind }[];
};
export type NoteNearbyQuery = {
  lat: number;
  lng: number;
  limit?: number;
  label?: string;
  drinks?: string[];
};
export type NoteNearbyResult = {
  origin: { lat: number; lng: number; label: string | null };
  outside_jeju: boolean;
  sellers: NoteSeller[];
  total: number;
  kind_labels: Record<NoteSellerKind, string>;
  notice: string;
  source_note: string;
};

// ── 술길 안내 챗봇 (docs/api.md '술길 안내 챗봇') ──
export type NoteGuideInfo = {
  greeting: string;
  examples: string[];
  notice: string;
  privacy: string;
};
export type NoteGuideTurn = { role: "user" | "bot"; text: string };
export type NoteGuideQuery = {
  message: string;
  drink?: string;
  lat?: number;
  lng?: number;
  label?: string;
  history?: NoteGuideTurn[];
};
export type NoteGuideBrewery = {
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string | null;
  lat: number;
  lng: number;
  visiting: boolean;
  activities: string[];
  closed_days: string[];
  can_buy: boolean;
  distance_km: number | null;
  travel_min: number | null;
  booking: string;
  source: { label: string; url: string | null };
};
export type NoteGuideSpot = {
  id: string;
  name: string;
  area: string;
  intro: string;
  lat: number;
  lng: number;
  from_name: string | null; // 이 장소에서
  travel_min: number | null; // 차로 약 몇 분
};
export type NoteGuideReply = {
  mode: "ai" | "rule"; // AI(Gemini)가 답했는지, 규칙 방식인지
  reply: string;
  drink: string | null;
  maker: string | null;
  intent: "buy" | "visit" | "where" | "spots" | null;
  origin: { lat: number; lng: number; label: string | null } | null;
  breweries: NoteGuideBrewery[];
  sellers: NoteSeller[];
  spots: NoteGuideSpot[]; // 근처 관광지 (양조장 여행과 같은 자료)
  suggestions: string[];
  notice: string;
};

// ── 양조장 여행 (내 위치에서 가기 좋은 양조장 한 곳 + 다른 후보) ──
export type NoteBreweryTripQuestion = {
  key: keyof NoteBreweryTripChoice;
  question: string;
  hint: string | null;
  options: { value: string; label: string }[];
};
export type NoteBreweryTripInfo = {
  questions: NoteBreweryTripQuestion[];
  /** GPS 를 못 쓸 때 고를 출발점 */
  start_points: NoteStartPoint[];
  activity_labels: Record<NoteActivity, string>;
  drink_type_labels: Record<NoteDrinkType, string>;
  notice: string;
  total: number;
};
/** 어디에서 찾을지: 현재 내 위치 또는 제주를 크게 나눈 지역 */
export type NoteTripWhere = "gps" | "jeju-city" | "east" | "west" | "south";
export type NoteBreweryTripChoice = {
  where: NoteTripWhere;
  purpose: NoteActivity | "any";
  drink: NoteDrinkType | "any";
};
/** 내 위치로 찾으면 위치(lat, lng)나 출발점 id 중 하나, 지역으로 찾으면 위치를 보내지 않습니다 */
export type NoteBreweryTripAnswer = NoteBreweryTripChoice &
  ({ lat: number; lng: number } | { start: string } | Record<never, never>);
export type NoteTripBrewery = Omit<
  NoteNearbyPlace,
  "distance_km" | "photos"
> & { drink_types: NoteDrinkType[] };
export type NoteBreweryTripVisit = {
  place: NoteTripBrewery;
  /** 출발지에서 어림 도로 거리 · 시간. 지역으로 찾으면 손님 위치를 몰라 null */
  travel_km: number | null;
  travel_min: number | null;
  /** 머무는 시간 어림(클래스면 2시간) */
  stay_min: number;
  reasons: string[];
};
/** 양조장에 들른 뒤 가볼 만한 명소. 사진은 위키미디어 공용(CC · 퍼블릭 도메인) — 찍은 사람 · 라이선스를 함께 보여 줍니다 */
export type NoteTripSpot = {
  id: string;
  name: string;
  area: string;
  intro: string;
  lat: number;
  lng: number;
  photo: { url: string; credit: string; license: string; source_url: string };
  /** 추천 양조장에서 어림 도로 거리 · 시간 */
  travel_km: number;
  travel_min: number;
};
export type NoteBreweryTripPlan = {
  title: string;
  /** region 이면 거리 · 시간을 보여 주지 않고, 지도에 출발점도 찍지 않습니다 */
  mode: "gps" | "region";
  start: NoteStartPoint;
  /** 가기 좋은 한 곳 */
  pick: NoteBreweryTripVisit;
  /** 다른 후보(최대 2곳) */
  others: NoteBreweryTripVisit[];
  /** 추천 양조장에서 가까운 명소(가까운 순). 첫째 사진을 대표 사진으로 씁니다 */
  spots: NoteTripSpot[];
  spot_note: string;
  notices: string[];
  activity_labels: Record<NoteActivity, string>;
  drink_type_labels: Record<NoteDrinkType, string>;
  unknown_visit: string;
};
