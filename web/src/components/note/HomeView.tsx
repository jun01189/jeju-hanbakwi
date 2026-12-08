"use client";

// 홈 — 기획안 6-1 "제주 술 이야기 한 편의 시 — 메인 비주얼".
// 제주 풍경(성산일출봉) 첫 화면 → 소개 한 줄 → 알기·찾기·경험하기 → 제주 술의 세 갈래 → 제주의 축제 슬라이드 → 메뉴 목차.
// 시 구절과 꽃 이야기는 서버(GET /note)에서 받고, 받기 전에도 첫 화면이 비지 않도록 제목·사진은 바로 그립니다.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLang, useT } from "@/hooks/useI18n";
import { useNoteHome } from "@/hooks/useNote";
import { NOTE_MENU } from "@/lib/brand";
import { FestivalSlider } from "./FestivalSlider";

// 첫 화면만 창 너비 전체로 펼칩니다(메뉴 줄 뒤까지). 100vw 는 스크롤바 폭까지 포함해 밀리므로 body(@container) 기준 cqw 를 씁니다.
const FULL_BLEED = "relative ml-[calc(50%-50cqw)] w-[100cqw]";

// 번호와 이어지는 메뉴만 여기에 두고, 제목 · 설명은 사전(t.home.flows)에서 같은 순서로 가져옵니다
const FLOWS = [
  { no: "01", menus: [1, 2] },
  { no: "02", menus: [0] },
  { no: "03", menus: [3] },
];

// 잔에 담긴 술 빛깔 — 뽀얀 탁주 · 호박빛 약주 · 투명한 증류주(색 값은 globals.css 토큰)
const KIND_FILL: Record<string, string> = {
  takju: "fill-takju",
  yakju: "fill-yakju",
  soju: "fill-soju",
};

/** 세 갈래 카드 위의 작은 잔 그림 — 점 색보다 '술의 빛깔'이 한눈에 보이게 */
function KindCup({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 64 48" className="h-10 w-14" aria-hidden="true">
      {/* 술: 잔의 아래 2/3 */}
      <path d="M8.6 20 H55.4 L51.8 37.5 Q50.5 43 44.5 43 H19.5 Q13.5 43 12.2 37.5 Z" className={KIND_FILL[id] ?? "fill-sand"} />
      {/* 술 위 표면의 옅은 빛 */}
      <path d="M8.6 20 H55.4" className="stroke-white" strokeWidth="1.5" opacity="0.8" />
      {/* 잔 테두리 */}
      <path d="M6 9 H58 L51.8 37.5 Q50.5 43 44.5 43 H19.5 Q13.5 43 12.2 37.5 Z" className="fill-none stroke-gold" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeView() {
  const { data } = useNoteHome();
  const t = useT();
  // 서버의 첫 화면 제목은 한국어라서, 다른 언어일 때는 사전의 서비스 이름을 씁니다
  const lang = useLang();

  return (
    <div className="space-y-14 md:space-y-20">
      {/* 1600px 넘는 넓은 화면에서는 사진을 왼쪽, 소개 글 · 알기 찾기 경험하기를 오른쪽에 나란히(폭 1600px, 가운데). 그보다 좁으면 지금처럼 위아래로 */}
      <div className="space-y-14 md:space-y-20 3xl:relative 3xl:mt-14 3xl:ml-[calc(50%-800px)] 3xl:grid 3xl:w-[1600px] 3xl:grid-cols-[minmax(0,1fr)_480px] 3xl:items-stretch 3xl:gap-12 3xl:space-y-0">
      {/* ── 메인 비주얼 — 참고 이미지처럼 창 너비 전체, 맨 위 메뉴 줄 뒤까지. 태블릿 이상은 사진 본래 비율(1672:941)로 좌우가 잘리지 않게 ── */}
      {/* 사진 원본 폭이 1672px 이라, 그보다 넓은 화면(1600px~)에서는 늘어나 흐려지지 않게 폭을 1600px 로 묶고 가운데 둡니다(모서리는 둥글게).
          세로는 화면 높이의 72% 까지만 — 넓은 화면에서 첫 화면이 너무 길어지지 않게 */}
      <section className={`${FULL_BLEED} -mt-8 flex h-[min(86svh,760px)] min-h-[560px] items-center overflow-hidden bg-[#efe6db] md:aspect-[1672/941] md:h-auto md:max-h-[72svh] md:min-h-[480px] 3xl:ml-0 3xl:mt-0 3xl:aspect-auto 3xl:h-auto 3xl:max-h-none 3xl:w-full 3xl:rounded-card`}>
        <img
          src="/hero/jeju-brewery.webp"
          alt={t.home.heroAlt}
          fetchPriority="high"
          className="hero-zoom absolute inset-0 h-full w-full object-cover object-[78%_50%] md:object-center"
        />
        {/* 사진을 또렷하게 보이려고 흐림 층은 모든 화면에서 뺐습니다(요청). 글자는 얇은 흰 테두리로 읽히게 합니다 */}

        <div className="relative mx-auto w-full max-w-6xl px-6 pt-24 md:px-8 lg:pt-16">
          <div className="rise-in max-w-xl space-y-6 border-l border-olive/50 pl-6 text-olive [text-shadow:0_0_6px_rgba(255,255,255,0.85)] md:pl-8 md:[text-shadow:none]">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">
              Jeju<span className="hidden sm:inline"> · {t.brand.tagline}</span>
            </p>
            <h1 className="break-keep text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl xl:text-6xl">{(lang === "ko" ? data?.hero.title : null) ?? t.brand.name}</h1>
            <div className="space-y-1 break-keep font-serif text-base leading-relaxed font-semibold text-olive-dark [text-shadow:0_0_4px_rgba(255,255,255,0.8),0_0_1px_rgba(255,255,255,1)] sm:text-lg">
              {(data?.hero.poem ?? []).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-2 [text-shadow:none]">
              <Link
                href="/taste"
                className="inline-flex items-center gap-2 rounded-pill bg-olive px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-olive-dark"
              >
                {t.home.ctaTaste} <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/trip"
                className="inline-flex items-center gap-2 rounded-pill border border-olive/60 bg-white/85 px-6 py-3 text-sm font-semibold text-olive transition-colors hover:bg-white"
              >
                {t.nav.trip}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-14 md:space-y-20 3xl:flex 3xl:flex-col 3xl:justify-center 3xl:gap-8 3xl:space-y-0">
      {/* ── 소개 한 줄 ── */}
      <section className="mx-auto max-w-3xl space-y-6 text-center 3xl:mx-0 3xl:space-y-4 3xl:text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Our Note</p>
        <h2 className="break-keep text-2xl font-bold leading-snug sm:text-3xl md:text-4xl 3xl:text-[1.75rem]">
          {t.home.introTitle1}
          <br />
          {t.home.introTitle2}
        </h2>
        <p className="text-muted 3xl:text-sm 3xl:leading-relaxed">
          {t.home.introBody}
        </p>
      </section>

      {/* ── 알기 · 찾기 · 경험하기 ── */}
      <section aria-label={t.home.flowsTitle} className="grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-3 3xl:grid-cols-1">
        {FLOWS.map(({ no, menus }, flowIdx) => (
          <article key={no} className="flex flex-col gap-4 bg-surface p-8 md:p-10 3xl:gap-1.5 3xl:px-6 3xl:py-4">
            {/* 넓은 화면 오른쪽 칸에서는 번호와 제목을 한 줄로 줄여 사진 높이 안에 들어가게 */}
            <p className="font-serif text-4xl text-gold 3xl:hidden">{no}</p>
            <h2 className="text-2xl font-bold 3xl:text-lg">
              <span className="mr-2 hidden font-serif text-gold 3xl:inline">{no}</span>
              {t.home.flows[flowIdx].title}
            </h2>
            <p className="text-sm leading-relaxed text-muted">{t.home.flows[flowIdx].body}</p>
            <div className="mt-auto flex flex-col gap-2 pt-4 3xl:flex-row 3xl:gap-6 3xl:pt-1">
              {menus.map((index) => (
                <Link
                  key={NOTE_MENU[index].href}
                  href={NOTE_MENU[index].href}
                  className="group inline-flex items-center justify-between border-t border-line pt-3 text-sm font-semibold hover:text-primary"
                >
                  {t.nav[NOTE_MENU[index].key]}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </article>
        ))}
      </section>
      </div>
      </div>

      {/* ── 제주 술의 세 갈래 — 위 '알기 · 찾기 · 경험하기', 아래 '제주의 축제'와 같은 흰 카드 · 가는 테두리 · 왼쪽 정렬 제목으로 맞춤.
          색 띠 바탕 대신 카드마다 술 빛깔을 담은 작은 잔 그림으로 세 갈래를 구분합니다 ── */}
      <section aria-labelledby="kinds-title" className="space-y-6">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Three Ways of Jeju Sool</p>
          <h2 id="kinds-title" className="break-keep text-2xl font-bold leading-snug md:text-4xl">{t.home.kindsTitle}</h2>
          <p className="break-keep text-muted">{t.home.kindsLead}</p>
        </div>
        {/* 서버에서 받기 전에는 빈 테두리 상자가 보이지 않게 카드 묶음을 그리지 않습니다 */}
        {!!data?.sool_kinds.length && (
        <ol className="grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-3">
          {data.sool_kinds.map((kind, i) => (
            <li key={kind.id} className="flex flex-col gap-4 bg-surface p-8 md:p-10">
              <div className="flex items-end justify-between">
                <KindCup id={kind.id} />
                <span className="font-serif text-3xl text-gold/70">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="space-y-1 pt-2">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-gold">{kind.label}</p>
                <h3 className="font-serif text-3xl font-bold">{kind.name}</h3>
              </div>
              <p className="break-keep text-sm leading-relaxed text-muted">{kind.story}</p>
              <p className="mt-auto border-t border-line pt-4 text-xs text-muted">
                <span className="mr-2 font-semibold text-ink">{t.home.examples}</span>
                {kind.examples.join(" · ")}
              </p>
            </li>
          ))}
        </ol>
        )}
      </section>

      {/* ── 제주의 축제 슬라이드(예전 '양조장으로 가는 길' 풍경 띠 자리) ── */}
      <FestivalSlider />

      {/* ── 메뉴 목차 ── */}
      <section className="space-y-6">
        <div className="flex items-end justify-between border-b border-ink pb-4">
          <h2 className="text-2xl font-bold md:text-3xl">{t.home.tocTitle}</h2>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Contents</p>
        </div>
        <ol>
          {NOTE_MENU.map((item, i) => (
            <li key={item.href} className="border-b border-line">
              <Link href={item.href} className="group grid grid-cols-[3rem_1fr_auto] items-center gap-4 py-5 md:grid-cols-[4rem_14rem_1fr_auto]">
                <span className="font-serif text-xl text-gold">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-serif text-lg font-bold group-hover:text-primary">{t.nav[item.key]}</span>
                <span className="hidden text-sm text-muted md:block">{t.home.menuNotes[i]}</span>
                <ArrowRight size={18} className="text-muted transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
