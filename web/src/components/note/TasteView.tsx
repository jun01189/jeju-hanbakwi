"use client";

// ① 취향으로 찾기 — 왼쪽에 간결한 '나의 맛 구조'(슬라이더 4개 + 도수 + 향의 결)를 두고,
// [나의 맛 구조 확인]을 누르면 오른쪽에 결과(분류 대표 사진 · 맞는 술)가 나타납니다. 휴대폰에서는 결과 위치로 스크롤합니다.
// 규칙은 서버(POST /note/taste)가 지킵니다: ① 맛 구조가 가장 가까운 분류 → ② 향의 결 → ③ 그 분류 안에서 도수가 가까운 순.
import { useRef, useState } from "react";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useApi } from "@/hooks/useApi";
import { useLang, useT } from "@/hooks/useI18n";
import type { Dict } from "@/i18n";
import { useNoteTaste } from "@/hooks/useNote";
import { postNoteTaste } from "@/lib/api";
import type {
  NoteAxisKey,
  NoteDrink,
  NoteTasteAnswer,
  NoteTasteInfo,
} from "@/lib/types";
import { axisPercent, drinkLabel, duplicateNames } from "@/lib/note/pure";
import { SellerFinder } from "./SellerFinder";
import { ShareCardButton } from "./ShareCard";
import { SwipeRow } from "./SwipeRow";

const START: NoteTasteAnswer = {
  sweet: 2,
  sour: 2,
  body: 3,
  intensity: 3,
  abv: 2,
  aroma: "상관없음",
};
const abvText = (abv: number | null, unknown: string) =>
  abv === null ? unknown : `${abv}%`;
const FIT_TONE: Record<string, string> = {
  "도수 딱 맞음": "text-secondary",
  "도수 가까움": "text-secondary/80",
  "도수 차이 있음": "text-muted",
  "도수 미확인": "text-primary-dark",
};

/** 얇은 선 슬라이더 한 줄: 양 끝 말(드라이 ↔ 달콤) · 현재 값 / 슬라이더 */
function TasteSlider({
  label,
  min,
  max,
  value,
  shown,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  shown: string;
  onChange: (v: number) => void;
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="whitespace-nowrap font-semibold">{label}</span>
        <span className="whitespace-nowrap font-serif text-xs text-primary sm:text-sm xl:text-xs">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="taste-range mt-1"
        style={{ "--fill": fill } as React.CSSProperties}
        aria-valuetext={`${label} ${shown}`}
      />
    </label>
  );
}

/**
 * 술 사진 — 그 술 이름 · 도수와 맞는 더술닷컴 제품 사진만 씁니다. 없으면 다른 술 사진으로 대신하지 않고 '사진 없음'.
 * 병 사진은 가로세로 비율이 제각각이라 잘라 내지 않고(contain) 흰 바탕에 통째로 보여 줍니다.
 */
export function DrinkPhoto({
  drink,
  className = "",
  showMissing = false,
  eager = false,
}: {
  drink: NoteDrink;
  className?: string;
  showMissing?: boolean;
  eager?: boolean; // 결과의 주인공 사진은 바로 불러옴(목록 사진은 화면에 보일 때 불러옴)
}) {
  const t = useT();
  if (!drink.photo) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-sand p-3 text-center ${className}`}
      >
        <span className="text-xs font-semibold text-muted">{t.taste.noPhoto}</span>
        {showMissing && drink.photo_missing && (
          <span className="text-[0.6875rem] text-muted">
            {drink.photo_missing}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className={`bg-white ${className}`}>
      <img
        src={drink.photo.url}
        alt={t.taste.photoAlt(drink.name)}
        loading={eager ? "eager" : "lazy"}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

/** 더술닷컴 제품 정보의 사실(제조사 · 종류 · 원재료 · 도수)만 이어 붙인 한 줄 소개. 지어낸 맛 표현은 넣지 않습니다 */
function introduce(drink: NoteDrink, t: Dict): string {
  const f = drink.facts;
  if (!f) return t.taste.introNoFacts;
  const main = f.ingredients
    ?.split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");
  const maker = drink.maker ?? "";
  const what = f.kind ? `${f.kind.split(",")[0].trim()}` : t.taste.defaultKind;
  const abv = abvText(drink.abv, t.taste.abvUnknown);
  return main
    ? t.taste.introWithMain(maker, main, abv, what)
    : t.taste.introPlain(maker, abv, what);
}

function DrinkCredit({ drink }: { drink: NoteDrink }) {
  const t = useT();
  if (!drink.photo) return null;
  return (
    <a
      href={drink.photo.product_url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[0.6875rem] text-secondary underline-offset-2 hover:underline"
    >
      {t.taste.credit(drink.photo.credit, drink.photo.listed_name)}
    </a>
  );
}

/** 출처 · 유의 문단 — 길어서 접어 두고 [자세히 보기]로 펼칩니다 */
function MoreInfo({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const t = useT();
  return (
    <details className={`group text-xs text-muted ${className}`}>
      <summary className="cursor-pointer select-none list-none font-semibold text-secondary underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
        <span className="mr-1 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
        {t.taste.moreInfo}
      </summary>
      <div className="mt-2 space-y-1 leading-relaxed">{children}</div>
    </details>
  );
}

/** 맛 구조 한 줄: 막대 하나에 '이 술'(올리브 선)과 '내 선택'(흰 점 · 버건디 테두리)을 함께, 굵기는 왼쪽 조절 막대와 같은 3px — 두 줄로 나란히 두면 복잡해 보여 한 줄로 합쳤습니다 */
function AxisBars({ label, mine, drink }: { label: string; mine: number; drink: number }) {
  const t = useT();
  const desc = `${t.taste.mine} ${mine} · ${t.taste.thisDrink} ${drink} (0~5)`;
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3 py-2.5 xl:py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd aria-label={`${label}: ${desc}`} title={desc}>
        {/* 점이 양 끝(0 · 5)에서 잘리지 않게 좌우 여백 안에 둡니다 */}
        <div className="relative mx-2 h-[3px] rounded-pill bg-line">
          <span className="absolute inset-y-0 left-0 rounded-pill bg-olive" style={{ width: `${axisPercent(drink)}%` }} />
          {/* 점과 막대 끝 사이(취향 차이)는 옅은 버건디로 — 점 색과 이어져 '내 취향까지의 차이'로 읽히게 */}
          <span
            className="absolute inset-y-0 rounded-pill bg-primary/25"
            style={{ left: `${axisPercent(Math.min(mine, drink))}%`, width: `${Math.abs(axisPercent(mine) - axisPercent(drink))}%` }}
          />
          <span
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-primary bg-white shadow-[0_1px_4px_rgb(0_0_0/0.15)]"
            style={{ left: `${axisPercent(mine)}%` }}
          />
        </div>
      </dd>
    </div>
  );
}

/** [확인]을 누른 순간의 맛 구조로 가장 잘 맞는 술 딱 한 개를 사진과 함께 보여 줍니다 */
function TasteResult({
  answer,
  info,
}: {
  answer: NoteTasteAnswer;
  info: NoteTasteInfo;
}) {
  const t = useT();
  const lang = useLang();
  const state = useApi(`note:taste:${lang}:${JSON.stringify(answer)}`, () =>
    postNoteTaste(answer, lang),
  );

  // 같은 이름의 술(오메기술 · 고소리술)은 양조장 이름을 붙여 구분합니다
  const dup = duplicateNames(info.categories.flatMap((c) => c.drinks.map((d) => d.name)));

  return (
    <Loadable {...state}>
      {(res) => {
        const drink = res.drinks[0]; // 규칙대로 고른 1순위 — 가장 맞는 분류 안에서 도수가 가까운 술(비슷하면 맛에 따라 돌아가며)
        return (
          // 넓은 화면(xl)에서는 추천 술 | 판매처를 나란히 둡니다. 판매처는 지도 · 목록을 담아 더 넓게(5:7)
          <div className="space-y-8 xl:grid xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:items-stretch xl:gap-6 xl:space-y-0">
            <article className="overflow-hidden rounded-card border border-line bg-surface shadow-sm md:grid md:grid-cols-[0.9fr_1.1fr] xl:block xl:self-start">
              <div className="relative border-b border-line md:border-b-0 md:border-r xl:border-b xl:border-r-0">
                <DrinkPhoto
                  drink={drink}
                  showMissing
                  eager
                  className="aspect-[4/5] w-full p-6 md:aspect-auto md:h-full md:min-h-[440px] xl:aspect-auto xl:h-52 xl:min-h-0 xl:p-4"
                />
                <span className="absolute left-4 top-4 rounded-pill bg-primary px-3 py-1 text-[0.6875rem] font-semibold text-white">
                  {res.category.name}
                </span>
              </div>

              <div className="flex flex-col gap-5 p-6 md:p-8 xl:gap-4 xl:p-5">
                <div className="space-y-2">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-gold">
                    {t.taste.matchLine(res.category_match)}
                  </p>
                  <h2 className="text-3xl font-bold md:text-4xl xl:text-3xl">
                    {drink.name}
                  </h2>
                  {drink.maker && (
                    <p className="text-sm text-muted">{drink.maker}</p>
                  )}
                  <p className="break-keep text-sm leading-relaxed">
                    {introduce(drink, t)}
                  </p>
                  <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-serif text-2xl text-primary">
                      {abvText(drink.abv, t.taste.abvUnknown)}
                    </span>
                    <span
                      className={`text-sm ${FIT_TONE[drink.abv_fit] ?? "text-muted"}`}
                    >
                      {t.taste.valueNames[drink.abv_fit] ?? drink.abv_fit}
                    </span>
                  </p>
                  <p className="text-sm text-muted">{res.category.like}</p>
                  <div className="pt-1">
                    <ShareCardButton
                      data={{
                        eyebrow: t.taste.share.eyebrow,
                        lead: t.taste.share.lead,
                        name: drink.name,
                        maker: drink.maker,
                        category: res.category.name,
                        abv: abvText(drink.abv, t.taste.abvUnknown),
                        match: t.taste.share.match(res.category_match),
                        axes: info.axes.map((axis) => ({ low: axis.low, high: axis.high, value: answer[axis.key as NoteAxisKey] })),
                        brand: t.brand.name,
                        site: typeof window === "undefined" ? "" : window.location.host,
                        notice: t.taste.share.notice,
                        photoUrl: drink.photo?.url ?? null,
                      }}
                    />
                  </div>
                </div>

                {drink.facts && (
                  <dl className="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1.5 rounded-card bg-sand p-4 text-sm">
                    <dt className="text-muted">{t.taste.factKind}</dt>
                    <dd>{drink.facts.kind ?? t.taste.needCheck}</dd>
                    <dt className="text-muted">{t.taste.factIngredients}</dt>
                    <dd className="break-keep">
                      {drink.facts.ingredients ?? t.taste.needCheck}
                    </dd>
                    <dt className="text-muted">{t.taste.factVolumeAbv}</dt>
                    <dd>
                      {drink.facts.volume ?? t.taste.needCheck} · {abvText(drink.abv, t.taste.abvUnknown)}
                    </dd>
                  </dl>
                )}

                <div>
                  <p className="mb-1 flex items-center gap-3 text-[0.6875rem] text-muted">
                    <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-pill border-2 border-primary bg-white" aria-hidden="true" />{t.taste.mine}</span>
                    <span className="inline-flex items-center gap-1"><span className="h-1.5 w-4 rounded-pill bg-olive" aria-hidden="true" />{t.taste.thisDrink}</span>
                  </p>
                  <dl className="divide-y divide-line border-y border-line">
                    {info.axes.map((axis) => (
                      <AxisBars
                        key={axis.key}
                        label={axis.label}
                        mine={answer[axis.key as NoteAxisKey]}
                        drink={res.category.profile[axis.key as NoteAxisKey]}
                      />
                    ))}
                  </dl>
                  <p className="mt-1 text-[0.6875rem] text-muted">{t.taste.axesNote}</p>
                </div>

                {/* 다른 추천 다섯 가지 — 서버가 여러 분류에서 고르게 골라 줍니다(한 분류 두 가지까지) */}
                {res.drinks.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted">{t.taste.alsoFit}</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {res.drinks.slice(1).map((d) => (
                        <li
                          key={d.id}
                          title={d.category_name}
                          className="rounded-pill border border-line px-2.5 py-1 text-xs"
                        >
                          {drinkLabel(d, dup)}
                          <span className="text-muted"> · {abvText(d.abv, t.taste.abvUnknown)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-auto space-y-1">
                  <DrinkCredit drink={drink} />
                  <MoreInfo className="text-[0.6875rem]">
                    <p>{res.drink_photo_note}</p>
                  </MoreInfo>
                </div>
              </div>
            </article>
            <SellerFinder
              drinks={res.drinks.map((d) => d.name)}
              topName={drink.name}
            />
          </div>
        );
      }}
    </Loadable>
  );
}

export function TasteView() {
  const t = useT();
  const info = useNoteTaste();
  // 분류 목록에서도 같은 이름의 술은 양조장 이름을 붙여 구분
  const dup = duplicateNames(info.data?.categories.flatMap((c) => c.drinks.map((d) => d.name)) ?? []);
  const [answer, setAnswer] = useState<NoteTasteAnswer>(START);
  const [checked, setChecked] = useState<NoteTasteAnswer | null>(null); // [확인]을 누른 순간의 값
  const resultRef = useRef<HTMLDivElement>(null);

  const set = (key: keyof NoteTasteAnswer, value: number | string) =>
    setAnswer((prev) => ({ ...prev, [key]: value }));
  const changed =
    checked !== null && JSON.stringify(checked) !== JSON.stringify(answer);

  const check = () => {
    setChecked(answer);
    // 휴대폰처럼 결과가 아래에 놓이는 화면에서는 결과 위치로 부드럽게 내려갑니다
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      );
    }
  };

  return (
    <div className="space-y-16">
      <Loadable {...info}>
        {(data) => (
          <>
            {/* ── 나의 맛 구조 (왼쪽, 따라 내려옴) + 결과 (오른쪽) ── */}
            <section className="grid items-start gap-6 lg:grid-cols-[360px_1fr] xl:grid-cols-[304px_1fr]">
              <aside className="space-y-5 rounded-card border border-line bg-surface p-6 shadow-sm lg:sticky lg:top-28">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">{t.taste.myStructure}</h2>
                  <button
                    type="button"
                    onClick={() => setAnswer(START)}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary"
                    aria-label={t.taste.resetAria}
                  >
                    <RotateCcw size={12} aria-hidden="true" /> {t.taste.reset}
                  </button>
                </div>

                <div className="space-y-4">
                  {data.axes.map((axis) => (
                    <TasteSlider
                      key={axis.key}
                      label={axis.label}
                      min={0}
                      max={5}
                      value={answer[axis.key as NoteAxisKey]}
                      shown={`${answer[axis.key as NoteAxisKey]}`}
                      onChange={(v) => set(axis.key, v)}
                    />
                  ))}
                  <TasteSlider
                    label={t.taste.abvSlider}
                    min={1}
                    max={5}
                    value={answer.abv}
                    shown={
                      data.abv_levels.find((l) => l.level === answer.abv)
                        ?.label ?? ""
                    }
                    onChange={(v) => set("abv", v)}
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold">{t.taste.aromaTitle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.aroma_types.map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={answer.aroma === type}
                        onClick={() => set("aroma", type)}
                        className={`rounded-pill border px-3 py-1 text-xs transition-colors ${
                          answer.aroma === type
                            ? "border-primary bg-primary text-white"
                            : "border-line text-muted hover:border-primary hover:text-ink"
                        }`}
                      >
                        {t.taste.valueNames[type] ?? type}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={check}
                  className="flex w-full items-center justify-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
                >
                  <Sparkles size={16} aria-hidden="true" /> {t.taste.check}
                </button>
                {changed && (
                  <p className="text-center text-xs text-primary">
                    {t.taste.changed}
                  </p>
                )}
              </aside>

              <div ref={resultRef} aria-live="polite" className="min-w-0 scroll-mt-28">
                {checked ? (
                  <TasteResult
                    key={JSON.stringify(checked)}
                    answer={checked}
                    info={data}
                  />
                ) : (
                  <div className="relative overflow-hidden rounded-card border border-line bg-basalt">
                    <div
                      className="grid grid-cols-3 gap-px opacity-80"
                      aria-hidden="true"
                    >
                      {data.categories
                        .flatMap((c) =>
                          c.drinks.filter((d) => d.photo).slice(0, 1),
                        )
                        .slice(0, 6)
                        .map((d) => (
                          <DrinkPhoto
                            key={d.id}
                            drink={d}
                            className="aspect-square w-full p-3"
                          />
                        ))}
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-basalt/60 p-8 text-center text-white">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.3em] text-gold">
                        Jeju Sool · 29
                      </p>
                      <p className="font-serif text-2xl font-bold">
                        {t.taste.emptyTitle}
                      </p>
                      <p className="text-sm text-white/80">
                        {t.taste.emptyBody}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ── 취향 분류 8가지 — 가로로 넘겨 보기 ── */}
            <section className="space-y-5">
              <div className="flex items-end justify-between border-b border-ink pb-3">
                <h2 className="text-2xl font-bold">
                  {t.taste.categoriesTitle}
                </h2>
                <p className="hidden items-center gap-1 text-xs text-muted md:flex">
                  {t.taste.swipeHint} <ArrowRight size={14} aria-hidden="true" />
                </p>
              </div>
              <SwipeRow label={t.taste.swipeLabel}>
                {data.categories.map((category, i) => (
                  <article
                    key={category.id}
                    className="w-72 shrink-0 snap-start overflow-hidden rounded-card border border-line bg-surface"
                  >
                    <div
                      className="relative grid h-36 gap-px bg-line"
                      // 술이 두 가지뿐인 분류는 두 칸으로(빈 회색 칸이 남지 않게)
                      style={{ gridTemplateColumns: `repeat(${Math.min(3, category.drinks.length)}, minmax(0, 1fr))` }}
                    >
                      {category.drinks.slice(0, 3).map((d) => (
                        <DrinkPhoto key={d.id} drink={d} className="h-36 p-2" />
                      ))}
                      <span className="absolute left-3 top-3 rounded-pill bg-white/90 px-2 py-0.5 font-serif text-xs text-gold">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="space-y-3 p-4">
                      <div>
                        <h3 className="font-serif font-bold leading-snug">
                          {category.name}
                        </h3>
                        <p className="mt-1 text-xs text-muted">
                          {category.like}
                        </p>
                      </div>
                      <ul className="divide-y divide-line text-sm">
                        {category.drinks.map((drink) => (
                          <li
                            key={drink.id}
                            className="flex justify-between gap-2 py-1.5"
                          >
                            <span className="truncate" title={drinkLabel(drink, dup)}>{drinkLabel(drink, dup)}</span>
                            <span
                              className={`shrink-0 text-xs ${drink.abv === null ? "text-primary-dark" : "text-muted"}`}
                            >
                              {abvText(drink.abv, t.taste.abvUnknown)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {category.profile ? (
                        <button
                          type="button"
                          onClick={() =>
                            setAnswer((prev) => ({
                              ...prev,
                              ...category.profile!,
                              aroma: category.aroma ?? "상관없음",
                            }))
                          }
                          className="w-full rounded-pill border border-line py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
                        >
                          {t.taste.applyProfile}
                        </button>
                      ) : (
                        <p className="text-center text-xs text-primary-dark">
                          {t.taste.noProfile}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </SwipeRow>
              <MoreInfo>
                <p>{data.drink_photo_note}</p>
                <p>{data.note}</p>
              </MoreInfo>
            </section>

          </>
        )}
      </Loadable>
    </div>
  );
}
