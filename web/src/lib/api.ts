// 서버(FastAPI)와 통하는 유일한 문입니다. 화면은 fetch 를 직접 부르지 않고 여기 함수만 씁니다.
// 주소·응답 모양은 docs/api.md 를 따릅니다.
import type { Lang } from "@/i18n";
import type {
  AdminAssistantReply,
  AdminChatTurn,
  AdminOverview,
  AdminPlaces,
  AdminUser,
  AdminUserPage,
  NoteEdit,
  NoteEditInput,
  UsageReport,
  NoteBrewery,
  NoteBreweryTripAnswer,
  NoteBreweryTripInfo,
  NoteBreweryTripPlan,
  NoteGuideInfo,
  NoteGuideQuery,
  NoteGuideReply,
  NoteFestivals,
  NoteHome,
  NoteProductDetail,
  NoteProductSummary,
  NoteNearbyInfo,
  NoteNearbyQuery,
  NoteNearbyResult,
  NoteShops,
  NoteTasteAnswer,
  NoteTasteInfo,
  NoteTasteResult,
  ServerStatus,
  SoolEvent,
  SoolFinderResult,
  SoolGuide,
  SoolPlace,
  SoolQuestion,
  SpotList,
  Taste,
} from "./types";

// 비워 두면 로컬 서버 주소를 씁니다. 값은 web/.env.local 의 NEXT_PUBLIC_API_URL 에서 옵니다.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

/** 서버가 오류를 돌려줬거나(status) 서버에 닿지 못했을 때(status 0) 던지는 오류 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** 쿼리 문자열을 만듭니다. 빈 값은 빼서 서버에 "빈 필터"가 가지 않게 합니다 */
export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** 서버 자료를 고른 언어로 받기. 한국어면 주소를 그대로 둡니다(지금까지와 같은 주소) */
export function withLang(path: string, lang: Lang): string {
  return lang === "ko" ? path : `${path}${path.includes("?") ? "&" : "?"}lang=${lang}`;
}

// token: 로그인이 필요한 주소에 붙이는 Supabase 로그인 토큰(관리자 화면). 서버가 이 토큰으로 누구인지 확인합니다
async function request<T>(path: string, options: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    // 서버가 꺼져 있거나 주소가 틀리면 fetch 자체가 실패합니다
    throw new ApiError(0, "서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, typeof body?.detail === "string" ? body.detail : `서버 오류 (${response.status})`);
  }
  if (response.status === 204) return undefined as T; // 되돌리기처럼 돌려줄 내용이 없는 답
  return response.json() as Promise<T>;
}

export const getStatus = () => request<ServerStatus>("/status");

// ── 관리자 ── 401(로그인 필요) · 403(관리자 아님)은 ApiError.status 로 구분합니다
export const getAdminOverview = (token: string) => request<AdminOverview>("/admin/overview", { token });
export const getAdminPlaces = (token: string) => request<AdminPlaces>("/admin/places", { token });
export const postAdminAssistant = (token: string, body: { message: string; history: AdminChatTurn[] }) =>
  request<AdminAssistantReply>("/admin/assistant", { method: "POST", body, token });
export const getNoteEdits = (token: string) => request<NoteEdit[]>("/admin/note-edits", { token });
export const saveNoteEdit = (token: string, body: NoteEditInput) =>
  request<NoteEdit>("/admin/note-edits", { method: "POST", body, token });
export const revertNoteEdit = (token: string, edit: { section: string; id: string; field: string }) =>
  request<void>(`/admin/note-edits${buildQuery(edit)}`, { method: "DELETE", token });
export const getAdminUsers = (token: string, params: { q?: string; cursor?: number | null }) =>
  request<AdminUserPage>(`/admin/users${buildQuery({ q: params.q, cursor: params.cursor, size: 20 })}`, { token });
export const patchAdminUser = (token: string, id: string, suspended: boolean) =>
  request<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { suspended }, token });
export const getAdminUsage = (token: string, days: number) =>
  request<UsageReport>(`/admin/ai-usage${buildQuery({ days })}`, { token });

export const getSpots = (params: { theme?: string; q?: string; size?: number } = {}) =>
  request<SpotList>(`/spots${buildQuery({ theme: params.theme, q: params.q, size: params.size ?? 6 })}`);

// ── 제주 전통주 ──
export const getSoolGuide = () => request<SoolGuide>("/sool");
export const getSoolEvents = () => request<SoolEvent[]>("/sool/events");
export const getSoolShops = () => request<SoolPlace[]>("/sool/shops");
export const getSoolBreweries = () => request<SoolPlace[]>("/sool/breweries");
export const getSoolQuestions = () => request<{ questions: SoolQuestion[] }>("/sool/finder");
export const postSoolFinder = (answer: Taste) =>
  request<SoolFinderResult[]>("/sool/finder", { method: "POST", body: answer });

// ── 제주 술 이야기 노트 ── 모두 lang(화면에서 고른 언어)을 붙여 보냅니다. 서버가 자료 글을 그 언어로 돌려줍니다(docs/api.md)
export const getNoteHome = (lang: Lang = "ko") => request<NoteHome>(withLang("/note", lang));
export const getNoteFestivals = (lang: Lang = "ko") => request<NoteFestivals>(withLang("/note/festivals", lang));
export const getNoteProducts = (lang: Lang = "ko") => request<NoteProductSummary[]>(withLang("/note/products", lang));
export const getNoteProduct = (id: string, lang: Lang = "ko") =>
  request<NoteProductDetail>(withLang(`/note/products/${encodeURIComponent(id)}`, lang));
export const getNoteTaste = (lang: Lang = "ko") => request<NoteTasteInfo>(withLang("/note/taste", lang));
export const postNoteTaste = (answer: NoteTasteAnswer, lang: Lang = "ko") =>
  request<NoteTasteResult>(withLang("/note/taste", lang), { method: "POST", body: answer });
export const getNoteShops = (lang: Lang = "ko") => request<NoteShops>(withLang("/note/shops", lang));
export const getNoteNearbyInfo = (lang: Lang = "ko") => request<NoteNearbyInfo>(withLang("/note/shops/nearby", lang));
/** 내 위치는 URL 이 아니라 본문으로 보냅니다(주소창 · 접속 기록에 남지 않게). 주소에는 언어만 붙습니다 */
export const postNoteNearby = (query: NoteNearbyQuery, lang: Lang = "ko") =>
  request<NoteNearbyResult>(withLang("/note/shops/nearby", lang), { method: "POST", body: query });
export const getNoteGuide = (lang: Lang = "ko") => request<NoteGuideInfo>(withLang("/note/guide", lang));
export const postNoteGuide = (query: NoteGuideQuery, lang: Lang = "ko") =>
  request<NoteGuideReply>(withLang("/note/guide", lang), { method: "POST", body: query });
export const getNoteBrewery = (lang: Lang = "ko") => request<NoteBrewery>(withLang("/note/brewery", lang));
export const getNoteBreweryTrip = (lang: Lang = "ko") => request<NoteBreweryTripInfo>(withLang("/note/brewery-trip", lang));
export const postNoteBreweryTrip = (answer: NoteBreweryTripAnswer, lang: Lang = "ko") =>
  request<NoteBreweryTripPlan>(withLang("/note/brewery-trip", lang), { method: "POST", body: answer });
