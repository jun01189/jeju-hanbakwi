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

export type SoolQuestion = { key: TasteKey; question: string; low: string; high: string };

export type SoolFinderResult = {
  id: string;
  name: string;
  taste: Taste;
  description: string;
  jeju_story: string;
  pairing: string;
  match: number;
};
