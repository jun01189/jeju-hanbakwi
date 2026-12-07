"use client";

// 관리자 화면의 상태: 로그인 → 서버에 상태판을 물음 → 401(다시 로그인) · 403(관리자 아님) · 오류 · 결과.
// 관리자인지는 서버가 정합니다. 이 훅은 서버의 답을 화면 상태로 바꿀 뿐입니다.
import { useCallback, useEffect, useState } from "react";
import { ApiError, getAdminOverview } from "@/lib/api";
import {
  adminLoginUrl,
  clearSession,
  loadSession,
  readLoginError,
  readLoginFromHash,
  saveSession,
  type AdminSession,
} from "@/lib/admin/session";
import type { AdminOverview } from "@/lib/types";

// Supabase 프로젝트 주소(공개 값). 비어 있으면 로그인 버튼 대신 '로그인 설정 전' 안내를 보여 줍니다
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export type AdminState =
  | { kind: "checking" }
  | { kind: "no-config" }
  | { kind: "signed-out"; message?: string }
  | { kind: "loading" }
  | { kind: "forbidden" }
  | { kind: "error"; message: string }
  | { kind: "ready"; overview: AdminOverview };

export function useAdmin() {
  const [state, setState] = useState<AdminState>({ kind: "checking" });
  const [session, setSession] = useState<AdminSession | null>(null);

  const load = useCallback(async (current: AdminSession) => {
    setState({ kind: "loading" });
    try {
      setState({ kind: "ready", overview: await getAdminOverview(current.token) });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
        setSession(null);
        setState({ kind: "signed-out", message: "로그인이 끝났어요. 다시 로그인해 주세요." });
      } else if (error instanceof ApiError && error.status === 403) {
        setState({ kind: "forbidden" });
      } else {
        setState({ kind: "error", message: error instanceof Error ? error.message : "알 수 없는 오류" });
      }
    }
  }, []);

  // 처음 열 때: 로그인에서 막 돌아왔으면 주소의 토큰을 꺼내 기억하고 주소에서는 지웁니다(화면 · 기록에 남지 않게)
  useEffect(() => {
    const start = async () => {
      await Promise.resolve();
      const now = Date.now();
      const fromLogin = readLoginFromHash(window.location.hash, now);
      const loginError = readLoginError(window.location.hash) ?? readLoginError(window.location.search);
      if (window.location.hash || loginError) window.history.replaceState(null, "", window.location.pathname);
      if (fromLogin) saveSession(fromLogin);
      const current = fromLogin ?? loadSession(now);
      if (!SUPABASE_URL && !current) return setState({ kind: "no-config" });
      if (!current) return setState({ kind: "signed-out", message: loginError ? `로그인하지 못했어요: ${loginError}` : undefined });
      setSession(current);
      await load(current);
    };
    void start();
  }, [load]);

  const login = useCallback(() => {
    window.location.href = adminLoginUrl(SUPABASE_URL, `${window.location.origin}/admin`);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
    setState({ kind: "signed-out" });
  }, []);

  const reload = useCallback(() => {
    if (session) void load(session);
  }, [session, load]);

  // 다른 구역(여행지 · 사용자 · AI 사용량)에서 401 을 받았을 때: 로그인이 끝났다고 알리고 다시 로그인하게 합니다
  const expire = useCallback(() => {
    clearSession();
    setSession(null);
    setState({ kind: "signed-out", message: "로그인이 끝났어요. 다시 로그인해 주세요." });
  }, []);

  return { state, token: session?.token ?? null, login, logout, reload, expire };
}
