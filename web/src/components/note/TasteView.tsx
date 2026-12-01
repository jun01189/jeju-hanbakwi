"use client";

// ① 취향으로 찾기 — 왼쪽에 간결한 '나의 맛 구조'(슬라이더 4개 + 도수 + 향의 결)를 두고,
// [나의 맛 구조 확인]을 누르면 오른쪽에 결과(분류 대표 사진 · 맞는 술)가 나타납니다. 휴대폰에서는 결과 위치로 스크롤합니다.
// 규칙은 서버(POST /note/taste)가 지킵니다: ① 맛 구조가 가장 가까운 분류 → ② 향의 결 → ③ 그 분류 안에서 도수가 가까운 순.
import { useRef, useState } from "react";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useNoteProducts, useNoteTaste } from "@/hooks/useNote";
import { postNoteTaste } from "@/lib/api";
import { filterProducts, type ProductFilter } from "@/lib/note/pure";
import type { NoteAxisKey, NoteCategoryPhoto, NoteTasteAnswer, NoteTasteInfo } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const START: NoteTasteAnswer = { sweet: 2, sour: 2, body: 3, intensity: 3, abv: 2, aroma: "상관없음" };
const abvText = (abv: number | null) => (abv === null ? "도수 미확인" : `${abv}%`);
const FIT_TONE: Record<string, string> = {
  "도수 딱 맞음": "text-secondary",
  "도수 가까움": "text-secondary/80",
  "도수 차이 있음": "text-muted",
  "도수 미확인": "text-primary-dark",
};

/** 얇은 선 슬라이더 한 줄: 이름 · 현재 값 / 슬라이더 / 양 끝 말 */
function TasteSlider({
  label,
  low,
  high,
  min,
  max,
  value,
  shown,
  onChange,
}: {
  label: string;
  low: string;
  high: string;
  min: number;
  max: number;
  value: number;
  shown: string;
  onChange: (v: number) => void;
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="font-serif text-primary">{shown}</span>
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
      <span className="flex justify-between text-[11px] text-muted">
        <span>{low}</span>
        <span>{high}</span>
      </span>
    </label>
  );
}

function Photo({ photo, className = "" }: { photo: NoteCategoryPhoto | null; className?: string }) {
  if (!photo) return <div className={`bg-sand ${className}`} aria-hidden="true" />;
  return <img src={photo.url} alt={photo.alt} loading="lazy" className={`object-cover ${className}`} />;
}

function Credit({ photo }: { photo: NoteCategoryPhoto | null }) {
  if (!photo) return null;
  return (
    <a href={photo.source} target="_blank" rel="noopener noreferrer" className="text-[10px] text-muted underline-offset-2 hover:underline">
      사진: {photo.credit}
    </a>
  );
}

/** [확인]을 누른 순간의 맛 구조로 결과를 불러옵니다. 확인할 때마다 새로 만들어져 그 값으로 한 번 부릅니다 */
function TasteResult({ answer, info }: { answer: NoteTasteAnswer; info: NoteTasteInfo }) {
  const state = useApi(`note:taste:${JSON.stringify(answer)}`, () => postNoteTaste(answer));
  const photoOf = (categoryId: string) => info.categories.find((c) => c.id === categoryId)?.photo ?? null;

  return (
    <Loadable {...state}>
      {(res) => (
        <article className="overflow-hidden rounded-card border border-line bg-surface shadow-sm">
          <div className="relative aspect-[16/9] bg-basalt">
            <Photo photo={res.category.photo} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-basalt/90 via-basalt/30 to-transparent" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 space-y-1 p-6 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Your Taste · {res.category_match}%</p>
              <h2 className="text-2xl font-bold md:text-3xl">{res.category.name}</h2>
              <p className="text-sm text-white/80">{res.category.like}</p>
            </div>
          </div>

          <div className="space-y-5 p-6">
            {/* 내가 고른 맛 ↔ 이 분류의 맛 — 한 줄씩 짧게 */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              {info.axes.map((axis) => {
                const mine = answer[axis.key as NoteAxisKey];
                const theirs = res.category.profile[axis.key as NoteAxisKey];
                return (
                  <div key={axis.key} className="space-y-1">
                    <dt className="text-muted">{axis.label}</dt>
                    <dd className="flex items-baseline gap-1 font-serif">
                      <span className="text-lg text-primary">{mine}</span>
                      <span className="text-muted">/ {theirs}</span>
                    </dd>
                  </div>
                );
              })}
            </dl>
            <p className="-mt-2 text-[11px] text-muted">내가 고른 값 / 이 분류의 맛 구조 (0~5)</p>

            <ol className="space-y-2">
              {res.drinks.map((drink, i) => (
                <li key={drink.id} className="flex items-center gap-3 rounded-card border border-line p-2 pr-4">
                  <Photo photo={photoOf(drink.category_id)} className="h-14 w-14 shrink-0 rounded-[10px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      <span className="mr-1.5 font-serif text-gold">{i + 1}</span>
                      {drink.name}
                    </p>
                    <p className="truncate text-xs text-muted">{drink.category_name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-serif text-lg leading-none">{abvText(drink.abv)}</p>
                    <p className={`mt-1 text-[11px] ${FIT_TONE[drink.abv_fit] ?? "text-muted"}`}>{drink.abv_fit}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="space-y-1 border-t border-line pt-3">
              <Credit photo={res.category.photo} />
              <p className="text-[10px] text-muted">{res.photo_note}</p>
              <p className="text-[10px] text-muted">{res.note}</p>
            </div>
          </div>
        </article>
      )}
    </Loadable>
  );
}

export function TasteView() {
  const info = useNoteTaste();
  const products = useNoteProducts();
  const [answer, setAnswer] = useState<NoteTasteAnswer>(START);
  const [checked, setChecked] = useState<NoteTasteAnswer | null>(null); // [확인]을 누른 순간의 값
  const [filter, setFilter] = useState<ProductFilter>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const set = (key: keyof NoteTasteAnswer, value: number | string) => setAnswer((prev) => ({ ...prev, [key]: value }));
  const changed = checked !== null && JSON.stringify(checked) !== JSON.stringify(answer);

  const check = () => {
    setChecked(answer);
    // 휴대폰처럼 결과가 아래에 놓이는 화면에서는 결과 위치로 부드럽게 내려갑니다
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };

  return (
    <div className="space-y-16">
      <Loadable {...info}>
        {(data) => (
          <>
            {/* ── 나의 맛 구조 (왼쪽, 따라 내려옴) + 결과 (오른쪽) ── */}
            <section className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
              <aside className="space-y-5 rounded-card border border-line bg-surface p-6 shadow-sm lg:sticky lg:top-28">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">나의 맛 구조</h2>
                  <button
                    type="button"
                    onClick={() => setAnswer(START)}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary"
                    aria-label="맛 구조 처음 값으로"
                  >
                    <RotateCcw size={12} aria-hidden="true" /> 초기화
                  </button>
                </div>

                <div className="space-y-4">
                  {data.axes.map((axis) => (
                    <TasteSlider
                      key={axis.key}
                      label={axis.label}
                      low={axis.low}
                      high={axis.high}
                      min={0}
                      max={5}
                      value={answer[axis.key as NoteAxisKey]}
                      shown={`${answer[axis.key as NoteAxisKey]}`}
                      onChange={(v) => set(axis.key, v)}
                    />
                  ))}
                  <TasteSlider
                    label="도수"
                    low="낮게"
                    high="높게"
                    min={1}
                    max={5}
                    value={answer.abv}
                    shown={data.abv_levels.find((l) => l.level === answer.abv)?.label ?? ""}
                    onChange={(v) => set("abv", v)}
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold">향의 결</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.aroma_types.map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={answer.aroma === type}
                        onClick={() => set("aroma", type)}
                        className={`rounded-pill border px-3 py-1 text-xs transition-colors ${
                          answer.aroma === type ? "border-primary bg-primary text-white" : "border-line text-muted hover:border-primary hover:text-ink"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={check}
                  className="flex w-full items-center justify-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
                >
                  <Sparkles size={16} aria-hidden="true" /> 나의 맛 구조 확인
                </button>
                {changed && <p className="text-center text-xs text-primary">값이 바뀌었어요. 다시 확인해 보세요.</p>}
              </aside>

              <div ref={resultRef} aria-live="polite" className="scroll-mt-28">
                {checked ? (
                  <TasteResult key={JSON.stringify(checked)} answer={checked} info={data} />
                ) : (
                  <div className="relative overflow-hidden rounded-card border border-line bg-basalt">
                    <div className="grid grid-cols-3 gap-px opacity-60" aria-hidden="true">
                      {data.categories
                        .filter((c) => c.photo)
                        .slice(0, 6)
                        .map((c) => (
                          <Photo key={c.id} photo={c.photo} className="aspect-square w-full" />
                        ))}
                    </div>
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-basalt/60 p-8 text-center text-white">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Jeju Sool · 33</p>
                      <p className="font-serif text-2xl font-bold">나에게 맞는 제주 술은?</p>
                      <p className="text-sm text-white/80">왼쪽에서 맛 구조를 고르고 [나의 맛 구조 확인]을 눌러 보세요.</p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ── 취향 분류 8가지 — 가로로 넘겨 보기 ── */}
            <section className="space-y-5">
              <div className="flex items-end justify-between border-b border-ink pb-3">
                <h2 className="text-2xl font-bold">취향 분류 8가지 · 제주 술 33종</h2>
                <p className="hidden items-center gap-1 text-xs text-muted md:flex">
                  옆으로 넘겨 보기 <ArrowRight size={14} aria-hidden="true" />
                </p>
              </div>
              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
                {data.categories.map((category, i) => (
                  <article key={category.id} className="w-72 shrink-0 snap-start overflow-hidden rounded-card border border-line bg-surface">
                    <div className="relative h-36">
                      <Photo photo={category.photo} className="absolute inset-0 h-full w-full" />
                      <span className="absolute left-3 top-3 rounded-pill bg-white/90 px-2 py-0.5 font-serif text-xs text-gold">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="space-y-3 p-4">
                      <div>
                        <h3 className="font-serif font-bold leading-snug">{category.name}</h3>
                        <p className="mt-1 text-xs text-muted">{category.like}</p>
                      </div>
                      <ul className="divide-y divide-line text-sm">
                        {category.drinks.map((drink) => (
                          <li key={drink.id} className="flex justify-between gap-2 py-1.5">
                            <span className="truncate">{drink.name}</span>
                            <span className={`shrink-0 text-xs ${drink.abv === null ? "text-primary-dark" : "text-muted"}`}>{abvText(drink.abv)}</span>
                          </li>
                        ))}
                      </ul>
                      {category.profile ? (
                        <button
                          type="button"
                          onClick={() => setAnswer((prev) => ({ ...prev, ...category.profile!, aroma: category.aroma ?? "상관없음" }))}
                          className="w-full rounded-pill border border-line py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
                        >
                          이 맛 구조로 맞추기
                        </button>
                      ) : (
                        <p className="text-center text-xs text-primary-dark">맛 정보 확인 중 · 추천 제외</p>
                      )}
                      <Credit photo={category.photo} />
                    </div>
                  </article>
                ))}
              </div>
              <p className="text-xs text-muted">
                {data.photo_note} {data.note}
              </p>
            </section>

            {/* ── 탐라아라길 제품 둘러보기 ── */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold">탐라아라길 제품 둘러보기</h2>
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                <button type="button" onClick={() => setFilter(null)} className={chip(filter === null)}>
                  전체
                </button>
                {data.filters.flatMap((group) =>
                  group.values.map((value) => {
                    const active = filter?.axis === group.axis && filter.value === value;
                    return (
                      <button key={`${group.axis}-${value}`} type="button" aria-pressed={active} onClick={() => setFilter({ axis: group.axis, value })} className={chip(active)}>
                        {value}
                      </button>
                    );
                  }),
                )}
              </div>
              <Loadable {...products}>
                {(list) => {
                  const shown = filterProducts(list, filter);
                  return shown.length === 0 ? (
                    <p className="rounded-card border border-line bg-surface p-6 text-center text-sm text-muted">이 태그의 제품이 없어요.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {shown.map((p) => (
                        <ProductCard key={p.id} product={p} />
                      ))}
                    </div>
                  );
                }}
              </Loadable>
            </section>
          </>
        )}
      </Loadable>
    </div>
  );
}
