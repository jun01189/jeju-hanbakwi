"use client";

// 기획안 6-4 공통 푸터. 문구는 서버(GET /note)에서 받고, 서버에 닿지 못해도 학습용 표시와 건강 경고는 항상 보입니다.
import Link from "next/link";
import { ServerStatusBadge } from "@/components/ServerStatusBadge";
import { useNoteHome } from "@/hooks/useNote";
import { setAdult } from "@/lib/note/storage";
import type { NoteNotice } from "@/lib/types";

const FALLBACK: NoteNotice = {
  learning: "학습용 결과물(공식 안내 아님)",
  health: "지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요.",
  source: "제품 정보 출처: 탐라아라길 농업회사법인(주) 제공 (확인일 표기)",
  brand_use: "탐라아라길 로고·제품 사진은 과제용으로만 사용",
  adult: "술 정보는 만 19세 이상 성인을 위한 안내입니다.",
};

export function SiteFooter() {
  const { data } = useNoteHome();
  const notice = data?.notice ?? FALLBACK;

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl space-y-2 px-4 py-6 text-xs text-muted">
        <p className="text-sm font-bold text-ink">{notice.learning}</p>
        <p>{notice.health}</p>
        <p>{notice.adult}</p>
        <p>{notice.source}</p>
        <p>{notice.brand_use}</p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <ServerStatusBadge />
          <Link href="/sool" className="underline hover:text-secondary">
            전통주 기초 · 축제 (참고)
          </Link>
          <button type="button" onClick={() => setAdult(null)} className="underline hover:text-secondary">
            나이 확인 다시 하기
          </button>
        </div>
      </div>
    </footer>
  );
}
