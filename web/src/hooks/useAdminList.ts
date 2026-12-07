"use client";

// 관리자 목록(여행지 · 사용자)의 상태: 불러오는 중 · 결과 · 오류 · 더 보기 · 한 줄 바꾸기.
// key(검색어 · 거르기)가 바뀌면 처음부터 다시 부르고, 늦게 도착한 예전 응답은 버립니다.
// 401(로그인 끝남)이면 onExpired 로 알려 관리자 화면이 다시 로그인하게 합니다.
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";

type Page<T, C> = { items: T[]; next_cursor: C | null; total?: number | null };

export function useAdminList<T, C>(key: string, loadPage: (cursor: C | null) => Promise<Page<T, C>>, onExpired: () => void) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [next, setNext] = useState<C | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0); // '다시 시도' 를 누를 때마다 1씩 늘려 다시 부릅니다
  const latest = useRef(loadPage);
  useEffect(() => {
    latest.current = loadPage; // 늘 마지막 검색 조건으로 부르게(아래 효과보다 먼저 돕니다)
  });

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setError(e instanceof Error ? e.message : "알 수 없는 오류");
    },
    [onExpired],
  );

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const page = await latest.current(null);
        if (cancelled) return;
        setItems(page.items);
        setNext(page.next_cursor);
        setTotal(page.total ?? null);
      } catch (e) {
        if (!cancelled) fail(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [key, round, fail]);

  const loadMore = useCallback(async () => {
    if (next === null || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await latest.current(next);
      setItems((before) => [...before, ...page.items]);
      setNext(page.next_cursor);
    } catch (e) {
      fail(e);
    } finally {
      setLoadingMore(false);
    }
  }, [next, loadingMore, fail]);

  /** 저장 뒤 서버가 돌려준 한 줄로 바꿉니다(목록을 다시 부르지 않아 스크롤이 그대로) */
  const replace = useCallback((item: T, same: (a: T) => boolean) => setItems((before) => before.map((a) => (same(a) ? item : a))), []);
  /** 새로 더한 것을 맨 위에 보여 줍니다 */
  const prepend = useCallback((item: T) => {
    setItems((before) => [item, ...before]);
    setTotal((count) => (count === null ? count : count + 1));
  }, []);
  const retry = useCallback(() => setRound((n) => n + 1), []);

  return { items, total, loading, loadingMore, error, hasMore: next !== null, loadMore, replace, prepend, retry };
}
