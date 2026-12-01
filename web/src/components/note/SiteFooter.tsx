"use client";

// 기획안 6-4 공통 푸터. 문구는 서버(GET /note)에서 받고, 서버에 닿지 못해도 학습용 표시와 건강 경고는 항상 보입니다.
// 와인 저장고 색(cellar) 띠 위에 두어 페이지 끝을 깊고 단단하게 마무리합니다.
import Link from "next/link";
import { ServerStatusBadge } from "@/components/ServerStatusBadge";
import { useNoteHome } from "@/hooks/useNote";
import { BRAND } from "@/lib/brand";
import { setAdult } from "@/lib/note/storage";
import { BAND_PHOTO, HERO_PHOTO } from "@/lib/note/photos";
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
    <footer className="bg-cellar bg-[radial-gradient(900px_400px_at_0%_0%,rgb(44_90_84/0.30),transparent_60%)] text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          <p className="font-serif text-2xl font-bold text-white">{BRAND.name}</p>
          <p className="text-sm">{BRAND.description}</p>
          <p className="inline-block border border-gold/60 px-3 py-1 text-xs font-semibold tracking-wide text-gold">{notice.learning}</p>
        </div>
        <div className="space-y-1.5 text-xs leading-relaxed">
          <p className="text-white/90">{notice.health}</p>
          <p>{notice.adult}</p>
          <p>{notice.source}</p>
          <p>{notice.brand_use}</p>
          <p>
            사진:{" "}
            <a href={HERO_PHOTO.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
              {HERO_PHOTO.credit}
            </a>
            {" · "}
            <a href={BAND_PHOTO.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
              {BAND_PHOTO.credit}
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-3">
            <ServerStatusBadge />
            <Link href="/sool" className="underline hover:text-white">
              전통주 기초 · 축제 (참고)
            </Link>
            <button type="button" onClick={() => setAdult(null)} className="underline hover:text-white">
              나이 확인 다시 하기
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
