"use client";

// 기획안 6-2 — 첫 방문 때 "만 19세 이상입니까?"를 묻습니다.
// '아니오'면 술 정보(취향 찾기 · 맛 프로필 · 판매처)는 잠그고 제주 이야기 콘텐츠만 볼 수 있게 합니다.
import { useAdult } from "@/hooks/useNote";
import { setAdult } from "@/lib/note/storage";

export function AdultGate() {
  const answer = useAdult();
  if (answer !== null) return null; // 이미 답했거나(yes/no) 서버에서 그리는 중(pending)

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="adult-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card bg-surface p-6 text-center shadow-lg">
        <p className="text-sm font-semibold text-secondary">제주 술 이야기 노트</p>
        <h2 id="adult-title" className="text-xl font-extrabold">
          만 19세 이상입니까?
        </h2>
        <p className="text-sm text-muted">
          이 사이트에는 전통주 정보가 있습니다. 19세 미만이면 제주 신화 · 꽃 · 오름 이야기만 볼 수 있어요.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAdult("no")}
            className="rounded-pill border border-line px-4 py-2.5 text-sm font-semibold hover:border-primary"
          >
            아니오
          </button>
          <button
            type="button"
            onClick={() => setAdult("yes")}
            className="rounded-pill bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            예, 만 19세 이상
          </button>
        </div>
        <p className="text-xs text-muted">학습용 결과물(공식 안내 아님)</p>
      </div>
    </div>
  );
}
