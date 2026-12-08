"use client";

// 술 정보 화면을 감쌉니다. 성인 확인에 '아니오'라고 답했으면 내용 대신 이야기 콘텐츠로 안내합니다.
import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "@/hooks/useI18n";
import { useAdult } from "@/hooks/useNote";
import { setAdult } from "@/lib/note/storage";

export function AdultOnly({ children }: { children: ReactNode }) {
  const answer = useAdult();
  const t = useT();

  if (answer === "no") {
    return (
      <div className="space-y-4 rounded-card border border-line bg-surface p-6 text-center md:p-10">
        <p className="text-sm text-muted">{t.adultOnly.instead}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/brewery" className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold hover:border-primary">
            {t.adultOnly.brewery}
          </Link>
          <Link href="/trip" className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold hover:border-primary">
            {t.adultOnly.trip}
          </Link>
        </div>
        <button type="button" onClick={() => setAdult(null)} className="text-xs text-muted underline">
          {t.adultOnly.again}
        </button>
      </div>
    );
  }
  // 답하기 전(null)이나 서버에서 그릴 때(pending)는 내용을 그리고, 위에 AdultGate 창이 덮습니다
  return <>{children}</>;
}
