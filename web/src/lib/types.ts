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
