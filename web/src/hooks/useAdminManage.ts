"use client";

// 관리자 구역 세 곳(여행지 · 사용자 · AI 사용량)의 불러오기와 저장. 화면 부품은 여기 함수만 부르고 서버 주소는 모릅니다.
import { useCallback } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useApi } from "@/hooks/useApi";
import {
  ApiError,
  addAdminSpot,
  getAdminSpots,
  getAdminUsage,
  getAdminUsers,
  getMeta,
  patchAdminSpot,
  patchAdminUser,
} from "@/lib/api";
import type { AdminSpot, AdminSpotInput, AdminUser } from "@/lib/types";

export type SpotShow = "all" | "visible" | "hidden";
const HIDDEN_PARAM: Record<SpotShow, boolean | undefined> = { all: undefined, visible: false, hidden: true };

/** 저장할 때 401 이면 다시 로그인하게, 그 밖의 오류는 문장으로 돌려줍니다(화면이 칸 아래에 보여 줌) */
async function attempt<T>(run: () => Promise<T>, onExpired: () => void): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
  try {
    return { ok: true, value: await run() };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) onExpired();
    return { ok: false, message: e instanceof Error ? e.message : "알 수 없는 오류" };
  }
}

export function useAdminSpots(token: string, query: string, show: SpotShow, onExpired: () => void) {
  const list = useAdminList<AdminSpot, number>(
    `${query}|${show}`,
    (cursor) => getAdminSpots(token, { q: query.trim() || undefined, hidden: HIDDEN_PARAM[show], cursor }),
    onExpired,
  );
  const { replace, prepend } = list;
  const meta = useApi("meta", getMeta);

  const add = useCallback(
    async (input: AdminSpotInput) => {
      const result = await attempt(() => addAdminSpot(token, input), onExpired);
      if (result.ok) prepend(result.value);
      return result;
    },
    [token, onExpired, prepend],
  );

  const update = useCallback(
    async (id: number, changes: Partial<AdminSpotInput>) => {
      const result = await attempt(() => patchAdminSpot(token, id, changes), onExpired);
      if (result.ok) replace(result.value, (spot) => spot.id === id);
      return result;
    },
    [token, onExpired, replace],
  );

  return { ...list, meta: meta.data, add, update };
}

export function useAdminUsers(token: string, query: string, onExpired: () => void) {
  const list = useAdminList<AdminUser, number>(
    query,
    (cursor) => getAdminUsers(token, { q: query.trim() || undefined, cursor }),
    onExpired,
  );
  const { replace } = list;

  const setSuspended = useCallback(
    async (id: string, suspended: boolean) => {
      const result = await attempt(() => patchAdminUser(token, id, suspended), onExpired);
      if (result.ok) replace(result.value, (user) => user.id === id);
      return result;
    },
    [token, onExpired, replace],
  );

  return { ...list, setSuspended };
}

export function useAdminUsage(token: string, days: number, onExpired: () => void) {
  return useApi(`usage-${days}`, () =>
    getAdminUsage(token, days).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      throw e;
    }),
  );
}
