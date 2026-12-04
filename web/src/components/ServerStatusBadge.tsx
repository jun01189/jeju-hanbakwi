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
        // 제주 술 노트는 DB 없이 서버의 자료 파일(api/data/note.json)만 씁니다. 그래서 DB 가 없어도 오류가 아니라 정상입니다
        : ["bg-secondary", "서버 연결됨"];

  return (
    <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-3 py-1 text-xs text-ink" title={API_URL}>
      <span className={`h-2 w-2 rounded-pill ${dot}`} aria-hidden="true" />
      {text}
    </p>
  );
}
