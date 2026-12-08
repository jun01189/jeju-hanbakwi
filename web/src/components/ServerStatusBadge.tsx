"use client";

// 서버(api)에 연결됐는지 보여 주는 작은 표시. 서버가 꺼져 있어도 화면은 그대로 움직입니다.
import { useApi } from "@/hooks/useApi";
import { useT } from "@/hooks/useI18n";
import { API_URL, getStatus } from "@/lib/api";

export function ServerStatusBadge() {
  const { loading, data, error } = useApi("status", getStatus);
  const t = useT();

  const [dot, text] = loading
    ? ["bg-line", t.server.checking]
    : error || !data
      ? ["bg-red-500", t.server.offline]
      : data.database === "ok"
        ? ["bg-secondary", t.server.onlineSpots(data.spots ?? 0)]
        // 제주 술 노트는 DB 없이 서버의 자료 파일(api/data/note.json)만 씁니다. 그래서 DB 가 없어도 오류가 아니라 정상입니다
        : ["bg-secondary", t.server.online];

  return (
    <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-3 py-1 text-xs text-ink" title={API_URL}>
      <span className={`h-2 w-2 rounded-pill ${dot}`} aria-hidden="true" />
      {text}
    </p>
  );
}
