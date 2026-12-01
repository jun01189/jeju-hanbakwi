"use client";

// ① 취향으로 찾기 — 와인처럼 맛 구조(단맛 · 산미 · 바디감 · 향의 강도)와 도수를 높낮이로 고르고,
// 향의 결을 하나 고르면 제주 전통주 33종 가운데 구조가 가까운 술을 서버(POST /note/taste)가 골라 줍니다.
// 아래에는 취향 분류 8가지와 술 목록, 탐라아라길 제품 태그 둘러보기를 둡니다.
import { useState } from "react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useNoteProducts, useNoteTaste } from "@/hooks/useNote";
import { postNoteTaste } from "@/lib/api";
import { filterProducts, type ProductFilter } from "@/lib/note/pure";
import type { NoteAxisKey, NoteDrink, NoteFinderProfile, NoteTasteAnswer, NoteTasteInfo, NoteTasteResult } from "@/lib/types";
import { ProductCard } from "./ProductCard";

type Result = { loading: boolean; error: string | null; data: NoteTasteResult | null };

const START: NoteTasteAnswer = { sweet: 2, sour: 2, body: 3, intensity: 3, abv: 2, aroma: "상관없음" };

const abvText = (abv: number | null) => (abv === null ? "도수 미확인" : `${abv}%`);

/** 0~5 값을 다섯 칸 막대로. 색 말고 숫자도 함께 보여 줍니다 */
function Pips({ value, tone = "bg-primary" }: { value: number; tone?: string }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`h-1.5 w-5 rounded-pill ${n <= value ? tone : "bg-line"}`} />
      ))}
    </span>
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

function DrinkRow({ drink, extra }: { drink: NoteDrink; extra?: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="flex items-baseline gap-2">
        <span className="w-6 shrink-0 text-right font-serif text-xs text-gold">{drink.no}</span>
        <span>{drink.name}</span>
      </span>
      <span className="flex items-center gap-2">
        {extra}
        <span className={`rounded-pill px-2 py-0.5 text-xs ${drink.abv === null ? "bg-sand text-primary-dark" : "bg-sand text-muted"}`}>
          {abvText(drink.abv)}
        </span>
      </span>
    </li>
  );
}

export function TasteView() {
  const info = useNoteTaste();
  const products = useNoteProducts();
  const [answer, setAnswer] = useState<NoteTasteAnswer>(START);
  const [result, setResult] = useState<Result | null>(null);
  const [filter, setFilter] = useState<ProductFilter>(null);

  const set = (key: keyof NoteTasteAnswer, value: number | string) => setAnswer({ ...answer, [key]: value });

  const submit = async () => {
    setResult({ loading: true, error: null, data: null });
    try {
      setResult({ loading: false, error: null, data: await postNoteTaste(answer) });
    } catch (error) {
      setResult({ loading: false, error: error instanceof Error ? error.message : "알 수 없는 오류", data: null });
    }
  };

  return (
    <div className="space-y-14">
      <Loadable {...info}>
        {(data) => (
          <>
            {/* ── 맛 구조 고르기 ── */}
            <section className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
              <div className="space-y-6 rounded-card border border-line bg-surface p-6 md:p-8">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Taste Structure</p>
                  <h2 className="text-2xl font-bold">나의 맛 구조</h2>
                  <p className="text-sm text-muted">와인을 고르듯 높낮이를 조절해 보세요.</p>
                </div>

                {data.axes.map((axis) => (
                  <label key={axis.key} className="block space-y-2">
                    <span className="flex items-center justify-between text-sm font-semibold">
                      {axis.label}
                      <span className="font-serif text-lg text-primary">{answer[axis.key as NoteAxisKey]}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={1}
                      value={answer[axis.key as NoteAxisKey]}
                      onChange={(e) => set(axis.key, Number(e.target.value))}
                      className="w-full accent-primary"
                    />
                    <span className="flex justify-between text-xs text-muted">
                      <span>{axis.low}</span>
                      <span>{axis.high}</span>
                    </span>
                  </label>
                ))}

                <label className="block space-y-2">
                  <span className="flex items-center justify-between text-sm font-semibold">
                    알코올 도수
                    <span className="text-sm text-primary">{data.abv_levels.find((l) => l.level === answer.abv)?.label}</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={answer.abv}
                    onChange={(e) => set("abv", Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                  <span className="flex justify-between text-xs text-muted">
                    <span>낮게</span>
                    <span>높게</span>
                  </span>
                </label>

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

                <button
                  type="button"
                  onClick={submit}
                  className="w-full rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
                >
                  나의 취향에 맞는 제주 술 찾기
                </button>
              </div>

              {/* ── 결과 ── */}
              <div aria-live="polite">
                {!result ? (
                  <div className="flex h-full min-h-64 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line p-8 text-center text-sm text-muted">
                    <p className="font-serif text-lg text-ink">맛 구조를 고르고 찾기를 눌러 보세요</p>
                    <p>제주 전통주 33종 가운데 구조가 가까운 술을 일치율 순으로 보여 드려요.</p>
                  </div>
                ) : (
                  <Loadable {...result}>
                    {(res) => (
                      <div className="space-y-5 rounded-card border border-primary bg-surface p-6 md:p-8">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Your Taste</p>
                          <h2 className="text-2xl font-bold">&lsquo;{res.category.name}&rsquo;</h2>
                          <p className="text-sm text-muted">{res.category.like}</p>
                        </div>

                        <table className="w-full text-xs">
                          <caption className="sr-only">내가 고른 맛과 이 취향 분류의 맛 구조 비교</caption>
                          <thead>
                            <tr className="text-muted">
                              <th className="text-left font-medium">맛</th>
                              <th className="text-left font-medium">내가 고른 맛</th>
                              <th className="text-left font-medium">이 분류의 맛</th>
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
                          </tbody>
                        </table>

                        <ol className="divide-y divide-line">
                          {res.drinks.map((drink, i) => (
                            <li key={drink.id} className="space-y-1 py-3">
                              <div className="flex items-center justify-between gap-3">
                                <p className="font-semibold">
                                  <span className="mr-2 font-serif text-gold">{i + 1}</span>
                                  {drink.name}
                                </p>
                                <span className="font-serif text-lg text-primary">{drink.match}%</span>
                              </div>
                              <div className="h-1 rounded-pill bg-line">
                                <div className="h-1 rounded-pill bg-primary" style={{ width: `${drink.match}%` }} />
                              </div>
                              <p className="text-xs text-muted">
                                {drink.category_name} · {abvText(drink.abv)}
                              </p>
                            </li>
                          ))}
                        </ol>
                        <p className="text-xs text-muted">{res.note}</p>
                      </div>
                    )}
                  </Loadable>
                )}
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
                      <div className="rounded-card bg-sand p-3">
                        <ProfileBars axes={data.axes} profile={category.profile} />
                        <p className="mt-2 text-xs text-muted">향의 결 · {category.aroma}</p>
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
