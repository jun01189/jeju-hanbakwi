// 관리자 로그인(구글, Supabase 를 거침) 토큰을 다루는 순수 함수들.
// 라이브러리를 더하지 않으려고 Supabase 로그인 주소로 바로 보냅니다. 돌아올 때 주소 # 뒤에 토큰이 붙어 옵니다.
// 토큰은 이 탭에서만(sessionStorage) 기억합니다. 탭을 닫으면 다시 로그인해야 합니다.
// 관리자인지는 이 값으로 정하지 않습니다 — 서버가 토큰을 확인하고 ADMIN_EMAILS 로 정합니다(401 · 403).

export type AdminSession = { token: string; expiresAt: number };

const KEY = "jeju-sool-note:admin";

/** Supabase 구글 로그인 주소. 로그인이 끝나면 redirectTo(관리자 화면)로 돌아옵니다 */
export function adminLoginUrl(supabaseUrl: string, redirectTo: string): string {
  const base = supabaseUrl.replace(/\/$/, "");
  return `${base}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
}

/** 로그인에서 돌아온 주소의 # 부분에서 토큰을 꺼냅니다. 없거나 오류면 null */
export function readLoginFromHash(hash: string, now: number): AdminSession | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const token = params.get("access_token");
  if (!token) return null;
  const seconds = Number(params.get("expires_in") ?? 3600);
  return { token, expiresAt: now + (Number.isFinite(seconds) && seconds > 0 ? seconds : 3600) * 1000 };
}

/** 로그인에 실패해 돌아왔을 때의 안내(# 또는 ? 의 error_description) */
export function readLoginError(hashOrSearch: string): string | null {
  const params = new URLSearchParams(hashOrSearch.replace(/^[#?]/, ""));
  return params.get("error_description") ?? params.get("error");
}

export const isExpired = (session: AdminSession, now: number) => session.expiresAt <= now + 30_000;

export function loadSession(now: number): AdminSession | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as AdminSession | null;
    return saved && typeof saved.token === "string" && !isExpired(saved, now) ? saved : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AdminSession) {
  sessionStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}
