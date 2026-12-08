"use client";

// 기획안 6-2 — 첫 방문 때 "만 19세 이상입니까?"를 묻습니다.
// '아니오'면 술 정보(취향 찾기 · 맛 프로필 · 판매처)는 잠그고 제주 이야기 콘텐츠만 볼 수 있게 합니다.
import { usePathname } from "next/navigation";
import { useT } from "@/hooks/useI18n";
import { useAdult } from "@/hooks/useNote";
import { setAdult } from "@/lib/note/storage";

export function AdultGate() {
  const answer = useAdult();
  const t = useT();
  // 관리자 화면은 술 정보를 보여 주는 곳이 아니고, 구글 로그인으로 따로 막으므로 묻지 않습니다(요청)
  const isAdminPage = usePathname()?.startsWith("/admin") ?? false;
  if (isAdminPage) return null;
  if (answer !== null) return null; // 이미 답했거나(yes/no) 서버에서 그리는 중(pending)

  return (
    // 경고 창이라는 느낌이 들도록 어두운 창 + 버건디 띠 + '19' 표시(청소년 유해 표시처럼 빨간 원). 뒤 화면은 흐리게 가립니다
    <div role="dialog" aria-modal="true" aria-labelledby="adult-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-card border border-white/10 bg-ink text-center text-white shadow-2xl">
        <div className="h-1 bg-primary" aria-hidden="true" />
        <div className="space-y-5 px-7 pb-7 pt-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-pill border-4 border-primary text-2xl font-extrabold text-white" aria-hidden="true">
            19
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Adults only</p>
            <h2 id="adult-title" className="text-2xl font-extrabold">
              {t.adultGate.question}
            </h2>
          </div>
          <p className="break-keep text-sm leading-relaxed text-white/70">
            {t.adultGate.body}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAdult("no")}
              className="rounded-pill border border-white/25 px-4 py-2.5 text-sm font-semibold text-white/85 hover:border-white/60 hover:text-white"
            >
              {t.adultGate.no}
            </button>
            <button
              type="button"
              onClick={() => setAdult("yes")}
              className="rounded-pill bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              {t.adultGate.yes}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
