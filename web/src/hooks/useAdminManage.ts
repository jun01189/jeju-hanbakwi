"use client";

// 관리자 구역 세 곳(양조장 · 명소 / 사용자 / AI 사용량)의 불러오기와 저장. 화면 부품은 여기 함수만 부르고 서버 주소는 모릅니다.
import { useCallback } from "react";
import { useAdminList } from "@/hooks/useAdminList";
import { useApi } from "@/hooks/useApi";
import { ApiError, getAdminPlaces, getAdminUsage, getAdminUsers, patchAdminUser } from "@/lib/api";
import type { AdminUser } from "@/lib/types";

/** 저장할 때 401 이면 다시 로그인하게, 그 밖의 오류는 문장으로 돌려줍니다(화면이 칸 아래에 보여 줌) */
async function attempt<T>(run: () => Promise<T>, onExpired: () => void): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
  try {
    return { ok: true, value: await run() };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) onExpired();
    return { ok: false, message: e instanceof Error ? e.message : "알 수 없는 오류" };
  }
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

/** 401(로그인 끝남)이면 관리자 화면에 알리고, 오류는 그대로 넘겨 화면이 문장으로 보여 주게 합니다 */
function watchExpired<T>(run: Promise<T>, onExpired: () => void): Promise<T> {
  return run.catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) onExpired();
    throw e;
  });
}

/** 사이트에 보이는 양조장 · 판매처 · 명소(note.json). round 가 바뀌면 다시 부릅니다('다시 시도') */
export function useAdminPlaces(token: string, round: number, onExpired: () => void) {
  return useApi(`places-${round}`, () => watchExpired(getAdminPlaces(token), onExpired));
}

export function useAdminUsage(token: string, days: number, onExpired: () => void) {
  return useApi(`usage-${days}`, () => watchExpired(getAdminUsage(token, days), onExpired));
}
