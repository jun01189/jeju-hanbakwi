"use client";

// 홈 화면 '제주의 축제' 슬라이드. 자료는 서버(GET /note/festivals)에서 받고, 넘김 계산은 lib/note/slide.ts 의 순수 함수로 합니다.
// - 시간이 지나면 오른쪽(다음 축제)으로 넘어가고, 마우스를 올리거나 손가락을 대거나 키보드로 들어오면 멈춥니다.
// - 움직임 줄이기 설정이면 저절로 넘기지 않습니다(앞 · 뒤 버튼과 점으로만).
// - 글은 낱말 단위로 줄을 바꾸되(break-keep), 띄어쓰기 없는 중국어는 넘칠 때 아무 데서나 바꿉니다(wrap-anywhere).
// - 사진 · 카드를 누르면 축제 공식 안내를 새 탭으로 엽니다. 사진 저작자 표기는 카드 링크 밖 따로 된 링크로 글 칸 아래에 둡니다(링크 안에 링크를 넣을 수 없어서).
// - 끝난 축제는 서버가 빼고 보내므로, 화면은 받은 것만 그리고 진행 중 · 예정 표시만 붙입니다.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useT } from "@/hooks/useI18n";
import { useNoteFestivals } from "@/hooks/useNote";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { AUTO_PLAY_MS, shouldAutoPlay, stepIndex, swipeStep } from "@/lib/note/slide";
import type { NoteFestival } from "@/lib/types";

export function FestivalSlider() {
  const t = useT();
  const { data, loading, error } = useNoteFestivals();

  return (
    <section aria-labelledby="festivals-title" className="space-y-6">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Jeju Festivals</p>
        <h2 id="festivals-title" className="break-keep wrap-anywhere text-2xl font-bold leading-snug md:text-4xl">
          {t.home.festivals.title}
        </h2>
        <p className="break-keep wrap-anywhere text-muted">{t.home.festivals.lead}</p>
      </div>
      {/* 축제 목록이 비면 Loadable 이 '없음' 안내를 그립니다 */}
      <Loadable loading={loading} error={error} data={data?.festivals ?? null} empty={t.home.festivals.empty}>
        {(festivals) => (
          <>
            <Slides items={festivals} />
            <div className="space-y-1 pt-2 text-xs text-muted">
              <p>{data?.note}</p>
              <p>{data?.source}</p>
            </div>
          </>
        )}
      </Loadable>
    </section>
  );
}

function Slides({ items }: { items: NoteFestival[] }) {
  const t = useT();
  const count = items.length;
  const [index, setIndex] = useState(0);
  // 마우스 · 손가락 · 키보드 초점이 슬라이드 위에 있는 동안은 멈춥니다
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useReducedMotion();
  const touchStartX = useRef<number | null>(null);

  const current = Math.min(index, count - 1); // 언어를 바꿔 개수가 달라져도 범위 안으로
  const playing = shouldAutoPlay({ count, paused: hovered || touching || focused, reducedMotion });

  // 칸이 바뀔 때마다 타이머를 새로 걸어, 버튼으로 넘긴 직후 바로 또 넘어가지 않게 합니다
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((i) => stepIndex(i, 1, count)), AUTO_PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, current, count]);

  const go = (step: number) => setIndex((i) => stepIndex(Math.min(i, count - 1), step, count));

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t.home.festivals.label}
      className="space-y-4"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
    >
      <div
        className="overflow-hidden rounded-card border border-line bg-surface"
        onTouchStart={(event) => {
          setTouching(true);
          touchStartX.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          setTouching(false);
          if (touchStartX.current === null) return;
          const step = swipeStep(event.changedTouches[0].clientX - touchStartX.current);
          touchStartX.current = null;
          if (step !== 0) go(step);
        }}
        onTouchCancel={() => setTouching(false)}
      >
        {/* 저절로 넘어가는 동안은 읽어 주지 않고, 멈췄을 때(직접 넘길 때)만 바뀐 카드를 읽어 줍니다 */}
        <ul
          aria-live={playing ? "off" : "polite"}
          className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {items.map((festival, i) => (
            <li
              key={festival.id}
              aria-roledescription="slide"
              aria-label={t.home.festivals.position(i + 1, count)}
              aria-hidden={i !== current}
              inert={i !== current}
              className="w-full shrink-0"
            >
              <FestivalCard festival={festival} />
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center">
          {items.map((festival, i) => (
            <button
              key={festival.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${t.home.festivals.goTo(i + 1)} · ${festival.name}`}
              aria-current={i === current}
              className="group grid h-8 w-8 place-items-center"
            >
              <span
                className={`block h-2.5 rounded-pill transition-all motion-reduce:transition-none ${
                  i === current ? "w-6 bg-primary" : "w-2.5 bg-line group-hover:bg-muted"
                }`}
              />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-muted" aria-hidden="true">
            {current + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t.home.festivals.prev}
            className="grid h-10 w-10 place-items-center rounded-pill border border-line bg-surface hover:border-primary hover:text-primary"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t.home.festivals.next}
            className="grid h-10 w-10 place-items-center rounded-pill border border-line bg-surface hover:border-primary hover:text-primary"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function FestivalCard({ festival }: { festival: NoteFestival }) {
  const t = useT();
  return (
    <div className="relative h-full">
      <a
        href={festival.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group grid h-full grid-rows-[auto_1fr] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-1"
        aria-label={`${festival.name} — ${t.home.festivals.open} ${t.home.festivals.newTab}`}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-sand md:aspect-auto md:min-h-[380px]">
          <img
            src={festival.photo.src}
            alt={festival.photo.alt}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </div>
        {/* 아래쪽 여백(pb)은 카드 밖에 따로 둔 사진 출처 줄 자리 */}
        <div className="flex flex-col gap-4 p-6 pb-12 md:p-10 md:pb-14">
          <p
            className={`self-start rounded-pill px-3 py-1 text-xs font-semibold ${
              festival.status === "now" ? "bg-primary text-white" : "bg-sand text-secondary"
            }`}
          >
            {t.home.festivals.status[festival.status]}
          </p>
          <h3 className="break-keep wrap-anywhere font-serif text-2xl font-bold group-hover:text-primary md:text-3xl">{festival.name}</h3>
          <p className="break-keep wrap-anywhere text-sm leading-relaxed text-muted">{festival.summary}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-gold">{t.home.festivals.period}</dt>
            <dd className="break-keep wrap-anywhere">{festival.period}</dd>
            <dt className="text-gold">{t.home.festivals.place}</dt>
            <dd className="break-keep wrap-anywhere">{festival.place}</dd>
          </dl>
          <span className="mt-auto inline-flex items-center gap-2 self-start border-b border-gold pb-1 text-sm font-semibold group-hover:text-primary">
            {t.home.festivals.open} <ExternalLink size={14} aria-hidden="true" />
          </span>
        </div>
      </a>
      {/* 사진 저작자 · 라이선스(CC BY-SA 등은 표기가 조건) — 사진 위가 아니라 글 칸 맨 아래에 작게. 넓은 화면은 사진 칸(40%) 오른쪽 */}
      <a
        href={festival.photo.source_url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-4 left-6 right-6 truncate text-[0.625rem] text-muted hover:text-primary md:left-[calc(40%+2.5rem)] md:right-10"
      >
        {t.home.photoCredit(festival.photo.credit)}
      </a>
    </div>
  );
}
