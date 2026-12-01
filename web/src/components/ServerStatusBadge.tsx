"use client";

// 서버(api)에 연결됐는지 보여 주는 작은 표시. 서버가 꺼져 있어도 화면은 그대로 움직입니다.
import { useApi } from "@/hooks/useApi";
import { API_URL, getStatus } from "@/lib/api";

export function ServerStatusBadge() {
  const { loading, data, error } = useApi("status", getStatus);

  const [dot, text] = loading
    ? ["bg-line", "서버 확인 중…"]
    : error || !data
      ? ["bg-red-500", "서버에 연결되지 않음"]
      : data.database === "ok"
        ? ["bg-secondary", `서버 연결됨 · 관광지 ${data.spots ?? 0}곳`]
        : ["bg-primary", "서버는 켜졌지만 DB 연결 오류"];

  return (
    <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-3 py-1 text-xs text-ink" title={API_URL}>
      <span className={`h-2 w-2 rounded-pill ${dot}`} aria-hidden="true" />
      {text}
    </p>
  );
}
