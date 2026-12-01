"use client";

// ① 취향으로 찾기 — 퀴즈(4문항, 음주량 문항 없음) + 필터형 목록. 질문과 결과 계산은 서버(/note/taste)가 합니다.
import { useState } from "react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useNoteProducts, useNoteTaste } from "@/hooks/useNote";
import { postNoteTaste } from "@/lib/api";
import { filterProducts, type ProductFilter } from "@/lib/note/pure";
import type { NoteTasteResult } from "@/lib/types";
import { ProductCard } from "./ProductCard";

type Result = { loading: boolean; error: string | null; data: NoteTasteResult | null };

export function TasteView() {
  const quiz = useNoteTaste();
  const products = useNoteProducts();
  const [answer, setAnswer] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [filter, setFilter] = useState<ProductFilter>(null);

  const submit = async () => {
    setResult({ loading: true, error: null, data: null });
    try {
      setResult({ loading: false, error: null, data: await postNoteTaste(answer) });
    } catch (error) {
      setResult({ loading: false, error: error instanceof Error ? error.message : "알 수 없는 오류", data: null });
    }
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="text-xl font-bold">취향 찾기 퀴즈</h2>
        <Loadable {...quiz}>
          {({ questions }) => {
            const done = questions.every((q) => answer[q.key]);
            return (
              <div className="space-y-5 rounded-card border border-line bg-surface p-5 md:p-8">
                {questions.map((q, index) => (
                  <fieldset key={q.key} className="space-y-2">
                    <legend className="font-semibold">
                      {index + 1}. {q.question}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={answer[q.key] === option.value}
                          onClick={() => setAnswer({ ...answer, [q.key]: option.value })}
                          className={chip(answer[q.key] === option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <button
                  type="button"
                  disabled={!done}
                  onClick={submit}
                  className="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {done ? "내 취향 보기" : `${questions.filter((q) => answer[q.key]).length} / ${questions.length} 답함`}
                </button>
              </div>
            );
          }}
        </Loadable>

        {result && (
          <Loadable {...result}>
            {(data) => (
              <div className="space-y-4 rounded-card border border-primary bg-surface p-5 md:p-8" aria-live="polite">
                <p className="text-sm font-semibold text-secondary">나의 제주 술 취향</p>
                <h3 className="text-2xl font-extrabold">&lsquo;{data.headline}&rsquo;</h3>
                <p>{data.message}</p>
                <div className="rounded-card bg-sand p-4">
                  <p className="text-sm font-bold text-secondary">제주 이야기 카드</p>
                  <p className="mt-1 text-sm">{data.story}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.results.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </Loadable>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">태그로 둘러보기</h2>
        <Loadable {...quiz}>
          {({ filters }) => (
            <div className="space-y-2">
              <button type="button" onClick={() => setFilter(null)} className={chip(filter === null)}>
                전체
              </button>
              {filters.map((group) => (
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
          )}
        </Loadable>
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
    </div>
  );
}
