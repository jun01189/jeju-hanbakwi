"use client";

// 가로로 넘겨 보는 줄. 휴대폰은 손가락으로 밀고, 마우스로는 밀 수 없으니 양옆 ◀ ▶ 단추로 카드 한 장씩 넘깁니다.
// (스크롤 막대를 숨겨 두어 마우스로는 넘길 방법이 없었음)
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/hooks/useI18n";

const side = "absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-pill border border-line bg-surface p-2 text-ink shadow-md hover:border-primary hover:text-primary sm:block";

export function SwipeRow({ children, label }: { children: ReactNode; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const t = useT();
  const [edge, setEdge] = useState({ start: true, end: false });

  // 지금 맨 앞 · 맨 끝인지 — 끝에서는 그쪽 단추를 숨깁니다
  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const slack = 24; // 카드가 칸에 맞춰 멈추며(snap) 양 끝에서 조금 남는 만큼
    setEdge({ start: el.scrollLeft <= slack, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - slack });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const move = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8; // 카드 한 장 + 사이 간격(gap-4)
    el.scrollBy({ left: step * direction, behavior: "smooth" });
  };

  return (
    <div className="relative">
      {!edge.start && (
        <button type="button" onClick={() => move(-1)} aria-label={t.common.prev(label)} className={`${side} -left-3`}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      )}
      <div ref={row} onScroll={update} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
        {children}
      </div>
      {!edge.end && (
        <button type="button" onClick={() => move(1)} aria-label={t.common.next(label)} className={`${side} -right-3`}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
