"use client";

// ① 취향으로 찾기 — 와인처럼 맛 구조(단맛 · 산미 · 바디감 · 향의 강도)와 도수를 0~5 버튼으로 고르고, 향의 결을 하나 고르면
// 서버(POST /note/taste)가 규칙대로 골라 줍니다. 버튼을 누르는 즉시 결과가 바뀝니다.
//   규칙: ① 맛 구조가 가장 가까운 취향 분류 → ② 향의 결이 다르면 뒤로 → ③ 그 분류 안에서 도수가 가까운 순
// 아래에는 취향 분류 8가지와 술 33종, 탐라아라길 제품 태그 둘러보기를 둡니다.
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useNoteProducts, useNoteTaste } from "@/hooks/useNote";
import { postNoteTaste } from "@/lib/api";
import { filterProducts, type ProductFilter } from "@/lib/note/pure";
import type { NoteAxisKey, NoteDrink, NoteFinderProfile, NoteTasteAnswer, NoteTasteInfo } from "@/lib/types";
import { ProductCard } from "./ProductCard";

const START: NoteTasteAnswer = { sweet: 2, sour: 2, body: 3, intensity: 3, abv: 2, aroma: "상관없음" };
const LEVELS = [0, 1, 2, 3, 4, 5];

const abvText = (abv: number | null) => (abv === null ? "도수 미확인" : `${abv}%`);
const FIT_TONE: Record<string, string> = {
  "도수 딱 맞음": "bg-secondary text-white",
  "도수 가까움": "bg-sand text-secondary",
  "도수 차이 있음": "bg-sand text-muted",
  "도수 미확인": "bg-sand text-primary-dark",
};

/** 0~5 값을 다섯 칸 막대로. 숫자도 함께 읽히도록 aria-label 을 붙입니다 */
function Pips({ value, tone = "bg-primary" }: { value: number; tone?: string }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-1.5 w-5 rounded-pill ${n <= value ? tone : "bg-line"}`} />
      ))}
    </span>
  );
}

/** 높낮이를 고르는 0~5 버튼 줄 — 와인 테이스팅 시트처럼 한 칸씩 누릅니다 */
function LevelButtons({
  label,
  low,
  high,
  value,
  levels = LEVELS,
  onChange,
  valueLabel,
}: {
  label: string;
  low: string;
  high: string;
  value: number;
  levels?: number[];
  onChange: (v: number) => void;
  valueLabel?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="flex w-full items-center justify-between text-sm font-semibold">
        {label}
        <span className="text-sm font-normal text-primary">{valueLabel ?? `${value} / 5`}</span>
      </legend>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))` }}>
        {levels.map((n) => {
          const active = value === n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={active}
              aria-label={`${label} ${n}`}
              onClick={() => onChange(n)}
              className={`h-10 rounded-card border text-sm font-semibold transition-colors ${
                active ? "border-primary bg-primary text-white" : n < value ? "border-primary/30 bg-primary/10 text-primary" : "border-line bg-surface text-muted hover:border-primary"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  );
}

function ProfileBars({ axes, profile }: { axes: NoteTasteInfo["axes"]; profile: NoteFinderProfile }) {
  return (
    <dl className="space-y-1.5 text-xs">
      {axes.map((axis) => (
        <div key={axis.key} className="flex items-center justify-between gap-3">
          <dt className="text-muted">{axis.label}</dt>
          <dd>
            <Pips value={profile[axis.key]} tone="bg-secondary" />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DrinkRow({ drink }: { drink: NoteDrink }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="flex items-baseline gap-2">
        <span className="w-6 shrink-0 text-right font-serif text-xs text-gold">{drink.no}</span>
        <span>{drink.name}</span>
      </span>
      <span className={`rounded-pill px-2 py-0.5 text-xs ${drink.abv === null ? "bg-sand text-primary-dark" : "bg-sand text-muted"}`}>{abvText(drink.abv)}</span>
    </li>
  );
}

export function TasteView() {
  const info = useNoteTaste();
  const products = useNoteProducts();
  const [answer, setAnswer] = useState<NoteTasteAnswer>(START);
  const [filter, setFilter] = useState<ProductFilter>(null);
  // 고른 값이 바뀔 때마다 바로 다시 계산합니다. 새 결과가 오기 전까지는 앞 결과를 그대로 둡니다.
  const result = useApi(`note:taste:${JSON.stringify(answer)}`, () => postNoteTaste(answer), { keepPrevious: true });

  const set = (key: keyof NoteTasteAnswer, value: number | string) => setAnswer((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-14">
      <Loadable {...info}>
        {(data) => (
          <>
            {/* ── 맛 구조 고르기 + 결과 ── */}
            <section className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
              <div className="space-y-6 rounded-card border border-line bg-surface p-6 md:p-8">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Taste Structure</p>
                    <h2 className="text-2xl font-bold">나의 맛 구조</h2>
                    <p className="text-sm text-muted">와인을 고르듯 0~5 사이에서 눌러 보세요. 누르는 즉시 결과가 바뀝니다.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAnswer(START)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-pill border border-line px-3 py-1.5 text-xs font-semibold hover:border-primary"
                  >
                    <RotateCcw size={12} aria-hidden="true" /> 처음으로
                  </button>
                </div>

                {data.axes.map((axis) => (
                  <LevelButtons
                    key={axis.key}
                    label={axis.label}
                    low={axis.low}
                    high={axis.high}
                    value={answer[axis.key as NoteAxisKey]}
                    onChange={(v) => set(axis.key, v)}
                  />
                ))}

                <LevelButtons
                  label="알코올 도수"
                  low="낮게"
                  high="높게"
                  levels={data.abv_levels.map((l) => l.level)}
                  value={answer.abv}
                  valueLabel={data.abv_levels.find((l) => l.level === answer.abv)?.label}
                  onChange={(v) => set("abv", v)}
                />

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">향의 결</legend>
                  <div className="flex flex-wrap gap-2">
                    {data.aroma_types.map((type) => (
                      <button key={type} type="button" aria-pressed={answer.aroma === type} onClick={() => set("aroma", type)} className={chip(answer.aroma === type)}>
                        {type}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <details className="rounded-card bg-sand p-4 text-xs text-muted">
                  <summary className="cursor-pointer font-semibold text-ink">추천 규칙</summary>
                  <ol className="mt-2 space-y-1">
                    {data.rule.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                </details>
              </div>

              <div aria-live="polite" className={result.loading && result.data ? "opacity-70 transition-opacity" : "transition-opacity"}>
                {/* 앞 결과가 있으면 '불러오는 중' 상자 대신 앞 결과를 살짝 흐리게 보여 줍니다 */}
                <Loadable loading={result.loading && !result.data} error={result.error} data={result.data}>
                  {(res) => (
                    <div className="space-y-5 rounded-card border border-primary bg-surface p-6 md:p-8">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Your Taste · 맛 구조 일치 {res.category_match}%</p>
                        <h2 className="text-2xl font-bold">&lsquo;{res.category.name}&rsquo;</h2>
                        <p className="text-sm text-muted">{res.category.like}</p>
                      </div>

                      <table className="w-full text-xs">
                        <caption className="sr-only">내가 고른 맛과 이 취향 분류의 맛 구조 비교</caption>
                        <thead>
                          <tr className="text-muted">
                            <th className="pb-1 text-left font-medium">맛</th>
                            <th className="pb-1 text-left font-medium">내가 고른 맛</th>
                            <th className="pb-1 text-left font-medium">이 분류의 맛</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.axes.map((axis) => (
                            <tr key={axis.key}>
                              <th scope="row" className="py-1 text-left font-medium">
                                {axis.label}
                              </th>
                              <td>
                                <Pips value={answer[axis.key as NoteAxisKey]} />
                              </td>
                              <td>
                                <Pips value={res.category.profile[axis.key as NoteAxisKey]} tone="bg-secondary" />
                              </td>
                            </tr>
                          ))}
                          <tr>
                            <th scope="row" className="py-1 text-left font-medium">
                              향의 결
                            </th>
                            <td className="text-muted">{answer.aroma}</td>
                            <td className="text-muted">{res.category.aroma}</td>
                          </tr>
                        </tbody>
                      </table>

                      <ol className="divide-y divide-line">
                        {res.drinks.map((drink, i) => (
                          <li key={drink.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-semibold">
                                <span className="mr-2 font-serif text-gold">{i + 1}</span>
                                {drink.name}
                              </p>
                              <p className="text-xs text-muted">
                                {drink.category_rank === 1 ? "나의 취향 분류" : `${drink.category_rank}번째로 가까운 분류`} · {drink.category_name}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-sm font-semibold">{abvText(drink.abv)}</span>
                              <span className={`rounded-pill px-2 py-0.5 text-[11px] ${FIT_TONE[drink.abv_fit] ?? "bg-sand text-muted"}`}>{drink.abv_fit}</span>
                            </div>
                          </li>
                        ))}
                      </ol>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted">취향 분류별 맛 구조 일치율</p>
                        <ul className="space-y-1.5">
                          {res.ranking.map((r) => (
                            <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-xs">
                              <span className={r.id === res.category.id ? "font-semibold text-ink" : "text-muted"}>{r.name}</span>
                              <span className="font-serif text-primary">{r.match}%</span>
                              <span className="col-span-2 h-1 rounded-pill bg-line">
                                <span className={`block h-1 rounded-pill ${r.id === res.category.id ? "bg-primary" : "bg-secondary/50"}`} style={{ width: `${r.match}%` }} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-xs text-muted">{res.note}</p>
                    </div>
                  )}
                </Loadable>
              </div>
            </section>

            {/* ── 취향 분류 8가지 ── */}
            <section className="space-y-6">
              <div className="flex items-end justify-between border-b border-ink pb-4">
                <h2 className="text-2xl font-bold">취향 분류 8가지 · 제주 술 33종</h2>
                <p className="hidden text-xs uppercase tracking-[0.3em] text-gold md:block">Categories</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {data.categories.map((category, i) => (
                  <article key={category.id} className="space-y-4 rounded-card border border-line bg-surface p-6">
                    <div className="space-y-1">
                      <p className="font-serif text-2xl text-gold">{String(i + 1).padStart(2, "0")}</p>
                      <h3 className="font-serif text-lg font-bold">{category.name}</h3>
                      <p className="text-sm text-muted">{category.like}</p>
                    </div>
                    {category.profile ? (
                      <div className="flex items-start justify-between gap-4 rounded-card bg-sand p-3">
                        <ProfileBars axes={data.axes} profile={category.profile} />
                        <div className="flex flex-col items-end gap-2">
                          <p className="text-xs text-muted">향의 결 · {category.aroma}</p>
                          <button
                            type="button"
                            onClick={() => setAnswer((prev) => ({ ...prev, ...category.profile!, aroma: category.aroma ?? "상관없음" }))}
                            className="rounded-pill border border-line bg-surface px-3 py-1 text-xs font-semibold hover:border-primary"
                          >
                            이 맛으로 맞추기
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-card bg-sand p-3 text-xs text-primary-dark">맛 정보 확인 중 — 취향 추천에서는 빠집니다</p>
                    )}
                    <ul className="divide-y divide-line">
                      {category.drinks.map((drink) => (
                        <DrinkRow key={drink.id} drink={drink} />
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
              <p className="text-xs text-muted">{data.note}</p>
            </section>

            {/* ── 탐라아라길 제품 태그로 둘러보기 ── */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold">탐라아라길 제품 둘러보기</h2>
              <div className="space-y-2">
                <button type="button" onClick={() => setFilter(null)} className={chip(filter === null)}>
                  전체
                </button>
                {data.filters.map((group) => (
                  <div key={group.axis} className="flex flex-wrap items-center gap-2">
                    <span className="w-28 shrink-0 text-sm font-semibold text-muted">{group.label}</span>
                    {group.values.map((value) => {
                      const active = filter?.axis === group.axis && filter.value === value;
                      return (
                        <button key={value} type="button" aria-pressed={active} onClick={() => setFilter({ axis: group.axis, value })} className={chip(active)}>
                          {value}
                        </button>
                      );
                    })}
                  </div>
                ))}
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
