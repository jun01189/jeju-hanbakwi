"use client";

// 나만의 술 찾기 테스트. 더술닷컴 'AI 소믈리에'의 흐름(시작 → 맛을 0~5 로 고르기 → 결과)을 참고하되
// 다른 사이트로 이동하지 않고 이 화면 안에서 끝납니다.
// 질문은 서버(GET /sool/finder)에서 받고, 결과 계산도 서버(POST /sool/finder)가 합니다.
import { useState } from "react";
import Link from "next/link";
import { useSoolQuestions } from "@/hooks/useSool";
import { postSoolFinder } from "@/lib/api";
import type { SoolFinderResult, Taste } from "@/lib/types";
import { Loadable } from "./Loadable";

const SCALE = [0, 1, 2, 3, 4, 5];
const EMPTY: Partial<Taste> = {};

type Result = { loading: boolean; error: string | null; data: SoolFinderResult[] | null };

export function FinderQuiz() {
  const questionsState = useSoolQuestions();
  // step: -1 시작 화면, 0~ 질문, 질문 수와 같으면 결과
  const [step, setStep] = useState(-1);
  const [answer, setAnswer] = useState<Partial<Taste>>(EMPTY);
  const [result, setResult] = useState<Result>({ loading: false, error: null, data: null });

  const restart = () => {
    setAnswer(EMPTY);
    setResult({ loading: false, error: null, data: null });
    setStep(-1);
  };

  const showResult = async (final: Taste, nextStep: number) => {
    setStep(nextStep);
    setResult({ loading: true, error: null, data: null });
    try {
      setResult({ loading: false, error: null, data: await postSoolFinder(final) });
    } catch (error) {
      setResult({ loading: false, error: error instanceof Error ? error.message : "알 수 없는 오류", data: null });
    }
  };

  return (
    <Loadable {...questionsState}>
      {({ questions }) => {
        if (step === -1) {
          return (
            <div className="rounded-card border border-line bg-surface p-6 text-center md:p-10">
              <p className="text-sm font-semibold text-secondary">제주 술 소믈리에 테스트</p>
              <h2 className="mt-2 text-2xl font-extrabold md:text-3xl">나에게 잘 맞는 제주 술은?</h2>
              <p className="mt-3 text-muted">
                맛 취향 {questions.length}가지를 고르면 어울리는 전통주 종류와 그 술에 담긴 제주 이야기를 알려 드려요.
              </p>
              <button
                type="button"
                onClick={() => setStep(0)}
                className="mt-6 rounded-pill bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark"
              >
                테스트 시작하기
              </button>
            </div>
          );
        }

        if (step < questions.length) {
          const q = questions[step];
          const value = answer[q.key];
          const last = step === questions.length - 1;
          return (
            <div className="rounded-card border border-line bg-surface p-6 md:p-10">
              <p className="text-sm text-muted">
                질문 {step + 1} / {questions.length}
              </p>
              <div className="mt-2 h-1.5 rounded-pill bg-sand">
                <div
                  className="h-1.5 rounded-pill bg-primary transition-all"
                  style={{ width: `${((step + 1) / questions.length) * 100}%` }}
                />
              </div>
              <h2 className="mt-6 text-xl font-bold md:text-2xl">{q.question}</h2>

              <fieldset className="mt-6">
                <legend className="sr-only">{q.question}</legend>
                <div className="grid grid-cols-6 gap-2">
                  {SCALE.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAnswer({ ...answer, [q.key]: n })}
                      aria-pressed={value === n}
                      className={`rounded-card border py-3 text-lg font-bold transition-colors ${
                        value === n ? "border-primary bg-primary text-white" : "border-line bg-sand hover:border-primary"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted">
                  <span>{q.low}</span>
                  <span>{q.high}</span>
                </div>
              </fieldset>

              <div className="mt-8 flex justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="rounded-pill border border-line px-5 py-2.5 text-sm font-medium hover:border-primary"
                >
                  이전
                </button>
                <button
                  type="button"
                  onClick={() => (last ? showResult(answer as Taste, step + 1) : setStep(step + 1))}
                  disabled={value === undefined}
                  className="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {last ? "결과 보기" : "다음으로"}
                </button>
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-4">
            <Loadable {...result}>
              {(results) => {
                const [best, ...others] = results;
                return (
                  <>
                    <section className="rounded-card border border-primary bg-surface p-6 md:p-8">
                      <p className="text-sm font-semibold text-secondary">나와 가장 잘 맞는 종류 · 일치율 {best.match}%</p>
                      <h2 className="mt-1 text-2xl font-extrabold md:text-3xl">{best.name}</h2>
                      <p className="mt-3">{best.description}</p>
                      <dl className="mt-4 grid gap-3 md:grid-cols-2">
                        <div className="rounded-card bg-sand p-4">
                          <dt className="text-sm font-bold text-secondary">제주 이야기</dt>
                          <dd className="mt-1 text-sm">{best.jeju_story}</dd>
                        </div>
                        <div className="rounded-card bg-sand p-4">
                          <dt className="text-sm font-bold text-secondary">어울리는 자리</dt>
                          <dd className="mt-1 text-sm">{best.pairing}</dd>
                        </div>
                      </dl>
                      <p className="mt-4 text-xs text-muted">
                        ※ 맛 값은 술 종류의 일반적인 경향이며, 특정 제품의 맛이나 도수를 뜻하지 않습니다. 제품 정보는 양조장에 확인해 주세요.
                      </p>
                    </section>

                    <section className="rounded-card border border-line bg-surface p-6">
                      <h3 className="font-bold">다른 종류와의 일치율</h3>
                      <ul className="mt-3 space-y-3">
                        {others.map((r) => (
                          <li key={r.id}>
                            <div className="flex justify-between text-sm">
                              <span>{r.name}</span>
                              <span className="text-muted">{r.match}%</span>
                            </div>
                            <div className="mt-1 h-2 rounded-pill bg-sand">
                              <div className="h-2 rounded-pill bg-secondary" style={{ width: `${r.match}%` }} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </>
                );
              }}
            </Loadable>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={restart}
                className="rounded-pill border border-line bg-surface px-5 py-2.5 text-sm font-medium hover:border-primary"
              >
                다시 해 보기
              </button>
              <Link
                href="/sool/breweries"
                className="rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                제주 양조장 찾아보기
              </Link>
            </div>
          </div>
        );
      }}
    </Loadable>
  );
}
