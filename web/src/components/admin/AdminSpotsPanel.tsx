"use client";

// 여행지 관리: 찾기 · 보이는 곳/숨긴 곳 거르기 · 더 보기 · 추가 · 수정 · 숨기기(되돌릴 수 있음, 지우기는 없음).
import { useState } from "react";
import { chip } from "@/components/ui";
import { useAdminSpots, type SpotShow } from "@/hooks/useAdminManage";
import type { AdminSpot } from "@/lib/types";
import { AdminSpotForm } from "./AdminSpotForm";
import { AdminSearch, Notice } from "./AdminParts";

const SHOWS: { id: SpotShow; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "visible", label: "보이는 곳" },
  { id: "hidden", label: "숨긴 곳" },
];
const SOURCE: Record<string, string> = { admin: "직접 입력", tourapi: "관광공사", sample: "예시" };

function Badge({ children, warn = false }: { children: React.ReactNode; warn?: boolean }) {
  return <span className={`rounded-pill px-2.5 py-0.5 text-xs ${warn ? "bg-primary/10 text-primary-dark" : "bg-sand text-muted"}`}>{children}</span>;
}

export function AdminSpotsPanel({ token, onExpired }: { token: string; onExpired: () => void }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<SpotShow>("all");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const spots = useAdminSpots(token, query, show, onExpired);

  const close = (message?: string) => {
    setEditing(null);
    if (message) setNotice(message);
  };
  const toggleHidden = async (spot: AdminSpot) => {
    const result = await spots.update(spot.id, { hidden: !spot.hidden });
    setNotice(
      !result.ok
        ? `바꾸지 못했어요: ${result.message}`
        : spot.hidden
          ? `'${spot.title}' 을(를) 다시 보이게 했어요.`
          : `'${spot.title}' 을(를) 숨겼어요. '다시 보이기'로 되돌릴 수 있어요.`,
    );
  };
  const formProps = { meta: spots.meta, onAdd: spots.add, onUpdate: spots.update, onClose: close };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold">여행지 {spots.total ?? spots.items.length}곳</h2>
        {editing !== "new" && (
          <button type="button" onClick={() => setEditing("new")} className="rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
            + 여행지 더하기
          </button>
        )}
      </div>
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      {editing === "new" && <AdminSpotForm {...formProps} />}

      <AdminSearch placeholder="이름 · 한 줄 소개로 찾기" onSearch={setQuery} />
      <div className="flex flex-wrap gap-2">
        {SHOWS.map((s) => (
          <button key={s.id} type="button" onClick={() => setShow(s.id)} className={chip(show === s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      {spots.loading ? (
        <p className="text-sm text-muted">불러오는 중…</p>
      ) : spots.error ? (
        <div className="space-y-2 rounded-card bg-sand p-4 text-sm">
          <p>여행지를 불러오지 못했어요: {spots.error}</p>
          <button type="button" onClick={spots.retry} className={chip(false)}>
            다시 시도
          </button>
        </div>
      ) : spots.items.length === 0 ? (
        <p className="rounded-card bg-sand p-4 text-sm">
          {query || show !== "all" ? "찾는 조건에 맞는 여행지가 없어요." : "아직 여행지가 없어요. '+ 여행지 더하기'로 첫 곳을 넣어 보세요."}
        </p>
      ) : (
        <ul className="space-y-3">
          {spots.items.map((spot) =>
            editing === spot.id ? (
              <li key={spot.id}>
                <AdminSpotForm {...formProps} original={spot} />
              </li>
            ) : (
              <li key={spot.id} className={`flex gap-3 rounded-card border border-line bg-surface p-3 ${spot.hidden ? "opacity-60" : ""}`}>
                {spot.image_url ? (
                  <img src={spot.image_url} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-card object-cover sm:h-20 sm:w-24" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-card bg-sand text-center text-xs text-muted sm:h-20 sm:w-24">사진 없음</div>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-semibold">
                    {spot.title} <span className="text-xs font-normal text-muted">{spot.category} · {spot.area}</span>
                  </p>
                  {spot.one_liner && <p className="truncate text-sm text-muted">{spot.one_liner}</p>}
                  <div className="flex flex-wrap gap-1.5">
                    {spot.hidden && <Badge warn>숨김</Badge>}
                    <Badge>{SOURCE[spot.source] ?? spot.source}</Badge>
                    {spot.lat === null && <Badge warn>좌표 없음</Badge>}
                    {spot.image_url && !spot.image_credit && <Badge warn>사진 출처 없음</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  <button type="button" onClick={() => setEditing(spot.id)} className={chip(false)}>
                    고치기
                  </button>
                  <button type="button" onClick={() => void toggleHidden(spot)} className={chip(false)}>
                    {spot.hidden ? "다시 보이기" : "숨기기"}
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
      {spots.hasMore && !spots.loading && (
        <button type="button" onClick={() => void spots.loadMore()} disabled={spots.loadingMore} className={chip(false)}>
          {spots.loadingMore ? "불러오는 중…" : "더 보기"}
        </button>
      )}
    </div>
  );
}
