"use client";

// 서버에서 값을 불러오는 상태(불러오는 중 · 결과 · 오류)를 한 곳에서 관리합니다.
// key 가 바뀌면 다시 부르고, 늦게 도착한 예전 응답은 버립니다(테마를 빠르게 바꿀 때 뒤섞이지 않게).
import { useEffect, useState } from "react";

type State<T> = { key: string | null; data: T | null; error: string | null };

/**
 * keepPrevious: 새 값을 불러오는 동안 바로 앞의 결과를 그대로 보여 줍니다(슬라이더처럼 자주 바뀌는 입력에서 화면이 깜빡이지 않게).
 */
export function useApi<T>(key: string, load: () => Promise<T>, { keepPrevious = false }: { keepPrevious?: boolean } = {}) {
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error: unknown) =>
        !cancelled && setState({ key, data: null, error: error instanceof Error ? error.message : "알 수 없는 오류" }),
      );
    return () => {
      cancelled = true;
    };
    // load 는 key 로 정해지므로 key 가 바뀔 때만 다시 부릅니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = state.key === key;
  return {
    loading: !current,
    data: current || keepPrevious ? state.data : null,
    error: current ? state.error : null,
  };
}
