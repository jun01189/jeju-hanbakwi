"use client";

// 홈 — 기획안 6-1 "제주 술 이야기 한 편의 시 — 메인 비주얼".
// 제주 풍경(성산일출봉) 첫 화면 → 소개 한 줄 → 알기·찾기·경험하기 → 풍경 띠(여행) → 사계절 꽃 달력 → 메뉴 목차.
// 시 구절과 꽃 이야기는 서버(GET /note)에서 받고, 받기 전에도 첫 화면이 비지 않도록 제목·사진은 바로 그립니다.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useNoteHome } from "@/hooks/useNote";
import { BRAND, NOTE_MENU } from "@/lib/brand";
import { BAND_PHOTO, photoSrcSet } from "@/lib/note/photos";

// 사진 · 어두운 띠는 화면 끝까지 펼치지 않고, 다른 구역과 같은 본문 폭 안에 둥근 모서리 상자로 둡니다.
// (창 전체 폭 · 화면 높이 88% 로 두었더니 배경이 너무 커서 구역끼리 균형이 맞지 않았습니다)
const PANEL = "relative overflow-hidden rounded-card";
// 첫 화면만 창 너비 전체로 펼칩니다(메뉴 줄 뒤까지). 100vw 는 스크롤바 폭까지 포함해 밀리므로 body(@container) 기준 cqw 를 씁니다.
const FULL_BLEED = "relative ml-[calc(50%-50cqw)] w-[100cqw]";

const FLOWS = [
  { no: "01", title: "알다", body: "어렵게 느껴지던 전통주를 좋아하는 계절과 맛, 제주 이야기로 시작합니다.", menus: [0, 1] },
  { no: "02", title: "찾다", body: "내 위치에서 가까운 제주 양조장과 그곳의 술을 찾아봅니다.", menus: [2] },
  { no: "03", title: "경험하다", body: "양조장 이야기를 읽고, 이동 시간과 방문 시간까지 넣은 양조장 코스로 찾아갑니다.", menus: [3, 4] },
];

const SEASON_ACCENT: Record<string, { dot: string; label: string }> = {
  겨울: { dot: "bg-[#c2414b]", label: "Winter" },
  봄: { dot: "bg-[#d9b23a]", label: "Spring" },
  가을: { dot: "bg-[#cfcac0]", label: "Autumn" },
};

const MENU_NOTES = [
  "맛 구조와 도수로 고르는 나의 제주 술 한 가지",
  "꽃술 3종과 푸드페어링 4종의 테이스팅 노트",
  "내 위치(GPS)에서 가까운 제주 양조장 추천 · 길찾기",
  "탐라와 아락, 고려에서 이어진 증류주의 길",
  "출발지 · 시간 · 체험으로 짜는 양조장 하루 코스",
];

function PhotoCredit({ photo, className = "" }: { photo: typeof BAND_PHOTO; className?: string }) {
  return (
    <a
      href={photo.source}
      target="_blank"
      rel="noopener noreferrer"
      className={`text-[0.625rem] tracking-wide text-white/60 hover:text-white ${className}`}
    >
      사진: {photo.credit}
    </a>
  );
}

export function HomeView() {
  const { data } = useNoteHome();
  const band = photoSrcSet(BAND_PHOTO);

  return (
    <div className="space-y-14 md:space-y-20">
      {/* ── 메인 비주얼 — 참고 이미지처럼 창 너비 전체, 맨 위 메뉴 줄 뒤까지. 태블릿 이상은 사진 본래 비율(1672:941)로 좌우가 잘리지 않게 ── */}
      <section className={`${FULL_BLEED} -mt-8 flex h-[min(86svh,760px)] min-h-[560px] items-center overflow-hidden bg-[#efe6db] md:aspect-[1672/941] md:h-auto md:max-h-[82svh] md:min-h-[520px]`}>
        <img
          src="/hero/jeju-brewery.webp"
          alt="제주 바다와 한라산을 배경으로 놓인 막걸리 · 맑은 술 병과 잔, 귤"
          fetchPriority="high"
          className="hero-zoom absolute inset-0 h-full w-full object-cover object-[78%_50%] md:object-center"
        />
        {/* 왼쪽 글자가 읽히도록 사진의 밝은 하늘빛을 왼쪽으로 펼치고, 메뉴 줄이 놓이는 위쪽도 살짝 밝힙니다 */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4efe6]/95 via-[#f4efe6]/80 to-[#f4efe6]/40 md:via-[#f4efe6]/45 md:to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#f4efe6]/80 to-transparent" aria-hidden="true" />
        {/* 사진 아래쪽을 페이지 바탕색으로 부드럽게 이어 다음 구역과 자연스럽게 연결 */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />

        <div className="relative mx-auto w-full max-w-6xl px-6 pt-24 md:px-8 lg:pt-16">
          <div className="rise-in max-w-xl space-y-6 border-l border-olive/50 pl-6 text-olive md:pl-8">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">
              Jeju<span className="hidden sm:inline"> · {BRAND.tagline}</span>
            </p>
            <h1 className="break-keep text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl xl:text-6xl">{data?.hero.title ?? BRAND.name}</h1>
            <div className="space-y-1 break-keep font-serif text-base leading-relaxed text-ink/80 sm:text-lg">
              {(data?.hero.poem ?? []).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/taste"
                className="inline-flex items-center gap-2 rounded-pill bg-olive px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-olive-dark"
              >
                내 취향의 제주 술 찾기 <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/trip"
                className="inline-flex items-center gap-2 rounded-pill border border-olive/60 bg-white/50 px-6 py-3 text-sm font-semibold text-olive backdrop-blur-sm transition-colors hover:bg-white/80"
              >
                양조장 여행 코스
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 소개 한 줄 ── */}
      <section className="mx-auto max-w-3xl space-y-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Our Note</p>
        <h2 className="break-keep text-2xl font-bold leading-snug sm:text-3xl md:text-4xl">
          술 한 병에 담긴 제주의 계절,
          <br />
          그 이야기를 한 편의 시로 읽습니다.
        </h2>
        <p className="text-muted">
          많이 마시는 법이 아니라, 이해하고 고르고 경험하는 법을 이야기합니다. 제주의 꽃과 신화, 바다와 사람의 이야기로 전통주를 만나 보세요.
        </p>
        <p className="text-xs text-muted">만든 사람 · {BRAND.author}</p>
      </section>

      {/* ── 알기 · 찾기 · 경험하기 ── */}
      <section aria-label="알기 · 찾기 · 경험하기" className="grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-3">
        {FLOWS.map(({ no, title, body, menus }) => (
          <article key={title} className="flex flex-col gap-4 bg-surface p-8 md:p-10">
            <p className="font-serif text-4xl text-gold">{no}</p>
            <h2 className="text-2xl font-bold">{title}</h2>
            <p className="text-sm leading-relaxed text-muted">{body}</p>
            <div className="mt-auto flex flex-col gap-2 pt-4">
              {menus.map((index) => (
                <Link
                  key={NOTE_MENU[index].href}
                  href={NOTE_MENU[index].href}
                  className="group inline-flex items-center justify-between border-t border-line pt-3 text-sm font-semibold hover:text-primary"
                >
                  {NOTE_MENU[index].label}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </article>
        ))}
      </section>

      {/* ── 풍경 띠 ── */}
      <section className={`${PANEL} flex min-h-[340px] items-center bg-basalt md:min-h-[380px]`}>
        <img
          src={band.src}
          srcSet={band.srcSet}
          sizes="100vw"
          alt={BAND_PHOTO.alt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-basalt/55" aria-hidden="true" />
        <div className="relative w-full px-6 py-12 md:px-12">
          <div className="max-w-xl space-y-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Brewery Journey</p>
            <h2 className="break-keep text-2xl font-bold leading-snug md:text-4xl">
              섬을 빚은 거인의 치맛자락을 따라,
              <br />
              양조장으로 가는 길
            </h2>
            <p className="text-white/80">
              성산의 해돋이, 구좌의 오름과 바다를 지나 술이 익어 가는 곳까지. 시음이 있는 날은 버스와 택시로 여유 있게 다녀오세요.
            </p>
            <Link
              href="/trip"
              className="inline-flex items-center gap-2 border-b border-gold pb-1 text-sm font-semibold text-white hover:text-gold"
            >
              나에게 맞는 여행 코스 보기 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <PhotoCredit photo={BAND_PHOTO} className="absolute bottom-3 right-4" />
      </section>

      {/* ── 사계절 꽃 달력 — 와인 저장고처럼 깊은 버건디 띠 위에 샴페인 골드 글자 ── */}
      <section
        className={`${PANEL} bg-cellar bg-[radial-gradient(900px_500px_at_15%_0%,rgb(161_156_113/0.28),transparent_60%),radial-gradient(800px_500px_at_100%_100%,rgb(214_140_60/0.22),transparent_65%)] px-6 py-14 text-white md:px-12 md:py-16`}
      >
        <div className="space-y-10">
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Flower Calendar</p>
            <h2 className="text-3xl font-bold md:text-4xl">제주 사계절 꽃 달력</h2>
            <p className="text-white/70">겨울 동백에서 봄 유채, 가을 메밀까지 — 꽃술에 담긴 계절</p>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {(data?.flowers ?? []).map((flower) => {
              const accent = SEASON_ACCENT[flower.season];
              return (
                <li key={flower.id} className="space-y-4 border-t border-gold/50 pt-6">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/60">
                    <span className={`h-2.5 w-2.5 rounded-pill ${accent?.dot ?? "bg-gold"}`} aria-hidden="true" />
                    {accent?.label} · {flower.season}
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-gold">{flower.name}</h3>
                  <p className="text-sm leading-relaxed text-white/75">{flower.story}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── 메뉴 목차 ── */}
      <section className="space-y-6">
        <div className="flex items-end justify-between border-b border-ink pb-4">
          <h2 className="text-2xl font-bold md:text-3xl">노트의 차례</h2>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Contents</p>
        </div>
        <ol>
          {NOTE_MENU.map((item, i) => (
            <li key={item.href} className="border-b border-line">
              <Link href={item.href} className="group grid grid-cols-[3rem_1fr_auto] items-center gap-4 py-5 md:grid-cols-[4rem_14rem_1fr_auto]">
                <span className="font-serif text-xl text-gold">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-serif text-lg font-bold group-hover:text-primary">{item.label}</span>
                <span className="hidden text-sm text-muted md:block">{MENU_NOTES[i]}</span>
                <ArrowRight size={18} className="text-muted transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
