"use client";

// 술 화면 맨 아래 안내. 서버(GET /sool)의 글을 쓰고, 서버에 닿지 못하면 화면에 둔 기본 글로 대신합니다.
// 학습용 표시와 건강 경고는 어떤 경우에도 빠지면 안 되기 때문입니다.
import { useSoolGuide } from "@/hooks/useSool";
import { FALLBACK_NOTICE } from "@/lib/sool/data";

export function SoolNoticeFooter() {
  const { data } = useSoolGuide();
  const notice = data?.notice ?? FALLBACK_NOTICE;

  return (
    <footer className="space-y-1 rounded-card border border-line bg-surface p-4 text-xs text-muted">
      <p className="font-bold text-ink">{notice.learning}</p>
      <p>{notice.adult}</p>
      <p>{notice.health}</p>
    </footer>
  );
}
