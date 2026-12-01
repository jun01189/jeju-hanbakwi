"use client";

// 술 정보 화면을 감쌉니다. 성인 확인에 '아니오'라고 답했으면 내용 대신 이야기 콘텐츠로 안내합니다.
import Link from "next/link";
import type { ReactNode } from "react";
import { useAdult } from "@/hooks/useNote";
import { setAdult } from "@/lib/note/storage";

export function AdultOnly({ children }: { children: ReactNode }) {
  const answer = useAdult();

  if (answer === "no") {
    return (
      <div className="space-y-4 rounded-card border border-line bg-surface p-6 text-center md:p-10">
        <h2 className="text-xl font-bold">술 정보는 만 19세 이상만 볼 수 있어요</h2>
        <p className="text-sm text-muted">대신 제주 신화와 꽃, 오름 이야기를 만나 보세요.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className="rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
            제주 꽃 달력
          </Link>
          <Link href="/brewery" className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold hover:border-primary">
            양조장 이야기
          </Link>
          <Link href="/trip" className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold hover:border-primary">
            제주 여행 코스
          </Link>
        </div>
        <button type="button" onClick={() => setAdult(null)} className="text-xs text-muted underline">
          나이 확인 다시 하기
        </button>
      </div>
    );
  }
  // 답하기 전(null)이나 서버에서 그릴 때(pending)는 내용을 그리고, 위에 AdultGate 창이 덮습니다
  return <>{children}</>;
}
