"use client";

// 홈 — 기획안 6-1 "제주 술 이야기 한 편의 시 — 메인 비주얼".
// 제주 풍경(성산일출봉) 첫 화면 → 소개 한 줄 → 알기·찾기·경험하기 → 풍경 띠(여행) → 사계절 꽃 달력 → 메뉴 목차.
// 시 구절과 꽃 이야기는 서버(GET /note)에서 받고, 받기 전에도 첫 화면이 비지 않도록 제목·사진은 바로 그립니다.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLang, useT } from "@/hooks/useI18n";
import { useNoteHome } from "@/hooks/useNote";
import { BRAND, NOTE_MENU } from "@/lib/brand";
import { BAND_PHOTO, photoSrcSet } from "@/lib/note/photos";

// 사진 · 어두운 띠는 화면 끝까지 펼치지 않고, 다른 구역과 같은 본문 폭 안에 둥근 모서리 상자로 둡니다.
// (창 전체 폭 · 화면 높이 88% 로 두었더니 배경이 너무 커서 구역끼리 균형이 맞지 않았습니다)
const PANEL = "relative overflow-hidden rounded-card";
// 첫 화면만 창 너비 전체로 펼칩니다(메뉴 줄 뒤까지). 100vw 는 스크롤바 폭까지 포함해 밀리므로 body(@container) 기준 cqw 를 씁니다.
const FULL_BLEED = "relative ml-[calc(50%-50cqw)] w-[100cqw]";

// 번호와 이어지는 메뉴만 여기에 두고, 제목 · 설명은 사전(t.home.flows)에서 같은 순서로 가져옵니다
const FLOWS = [
  { no: "01", menus: [1, 2] },
  { no: "02", menus: [0] },
  { no: "03", menus: [3] },
];

// 예전 꽃 달력의 세 점 색을 그대로 — 뽀얀 탁주 · 맑은 금빛 약주 · 붉은 동백빛 증류주
const KIND_DOT: Record<string, string> = {
  takju: "bg-[#cfcac0]",
  yakju: "bg-[#d9b23a]",
  soju: "bg-[#c2414b]",
};

function PhotoCredit({ photo, className = "" }: { photo: typeof BAND_PHOTO; className?: string }) {
  const t = useT();
  return (
    <a
      href={photo.source}
      target="_blank"
      rel="noopener noreferrer"
      className={`text-[0.625rem] tracking-wide text-white/60 hover:text-white ${className}`}
    >
      {t.home.photoCredit(photo.credit)}
    </a>
  );
}

export function HomeView() {
  const { data } = useNoteHome();
  const t = useT();
  // 서버의 첫 화면 제목은 한국어라서, 다른 언어일 때는 사전의 서비스 이름을 씁니다
  const lang = useLang();
  const band = photoSrcSet(BAND_PHOTO);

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
        <p className="text-xs text-muted">{t.home.madeBy} · {BRAND.author}</p>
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

      {/* ── 풍경 띠 ── */}
      <section className={`${PANEL} flex min-h-[340px] items-center bg-basalt md:min-h-[380px]`}>
        <img
          src={band.src}
          srcSet={band.srcSet}
          sizes="100vw"
          alt={t.home.bandAlt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-basalt/55" aria-hidden="true" />
        <div className="relative w-full px-6 py-12 md:px-12">
          <div className="max-w-xl space-y-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Brewery Journey</p>
            <h2 className="break-keep text-2xl font-bold leading-snug md:text-4xl">
              {t.home.bandTitle1}
              <br />
              {t.home.bandTitle2}
            </h2>
            <p className="text-white/80">
              {t.home.bandBody}
            </p>
            <Link
              href="/trip"
              className="inline-flex items-center gap-2 border-b border-gold pb-1 text-sm font-semibold text-white hover:text-gold"
            >
              {t.home.bandCta} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <PhotoCredit photo={BAND_PHOTO} className="absolute bottom-3 right-4" />
      </section>

      {/* ── 제주 술의 세 갈래(예전 꽃 달력 자리 · 같은 틀과 색) — 와인 저장고처럼 깊은 버건디 띠 위에 샴페인 골드 글자 ── */}
      <section
        className={`${PANEL} bg-cellar bg-[radial-gradient(900px_500px_at_15%_0%,rgb(161_156_113/0.28),transparent_60%),radial-gradient(800px_500px_at_100%_100%,rgb(214_140_60/0.22),transparent_65%)] px-6 py-14 text-white md:px-12 md:py-16`}
      >
        <div className="space-y-10">
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">Three Ways of Jeju Sool</p>
            <h2 className="text-3xl font-bold md:text-4xl">{t.home.kindsTitle}</h2>
            <p className="text-white/70">{t.home.kindsLead}</p>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {(data?.sool_kinds ?? []).map((kind, i) => (
              <li key={kind.id} className="space-y-4 border-t border-gold/50 pt-6">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/60">
                  <span className={`h-2.5 w-2.5 rounded-pill ${KIND_DOT[kind.id] ?? "bg-gold"}`} aria-hidden="true" />
                  {String(i + 1).padStart(2, "0")} · {kind.label}
                </p>
                <h3 className="font-serif text-3xl font-bold text-gold">{kind.name}</h3>
                <p className="text-sm leading-relaxed text-white/75">{kind.story}</p>
                <p className="text-xs text-white/55">{t.home.examples} {kind.examples.join(" · ")}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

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
