// 서버(FastAPI)와 통하는 유일한 문입니다. 화면은 fetch 를 직접 부르지 않고 여기 함수만 씁니다.
// 주소·응답 모양은 docs/api.md 를 따릅니다.
import type { ServerStatus, SpotList } from "./types";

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

async function request<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`);
  } catch {
    // 서버가 꺼져 있거나 주소가 틀리면 fetch 자체가 실패합니다
    throw new ApiError(0, "서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, typeof body?.detail === "string" ? body.detail : `서버 오류 (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const getStatus = () => request<ServerStatus>("/status");

export const getSpots = (params: { theme?: string; q?: string; size?: number } = {}) =>
  request<SpotList>(`/spots${buildQuery({ theme: params.theme, q: params.q, size: params.size ?? 6 })}`);
