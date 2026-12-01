"use client";

// ⑤ 취향에 맞는 양조장 여행 추천 — 기획안 5장. 여행 취향 3문항 → 코스 추천(서버 POST /note/trip).
// 공유 주소(?course=…&season=…)로 들어오면 그 코스를 바로 엽니다(GET /note/courses/{id}).
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bus } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { SourceLink } from "@/components/sool/SourceLink";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useNoteTrip, useSavedCourses } from "@/hooks/useNote";
import { getNoteCourse, postNoteTrip } from "@/lib/api";
import type { NoteTripAnswer, NoteTripResult } from "@/lib/types";
import { CourseCard } from "./CourseCard";

type Result = { loading: boolean; error: string | null; data: NoteTripResult | null };

function SharedCourse({ id, season }: { id: string; season?: string }) {
  const state = useApi(`note:course:${id}:${season ?? ""}`, () => getNoteCourse(id, season));
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">공유받은 코스</h2>
      <Loadable {...state}>{(course) => <CourseCard course={course} season={season} highlight />}</Loadable>
    </section>
  );
}

export function TripView() {
  const params = useSearchParams();
  const sharedId = params.get("course");
  const sharedSeason = params.get("season") ?? undefined;
  const info = useNoteTrip();
  const saved = useSavedCourses();
  const [answer, setAnswer] = useState<Partial<NoteTripAnswer>>({});
  const [result, setResult] = useState<Result | null>(null);

  const submit = async () => {
    setResult({ loading: true, error: null, data: null });
    try {
      setResult({ loading: false, error: null, data: await postNoteTrip(answer as NoteTripAnswer) });
    } catch (error) {
      setResult({ loading: false, error: error instanceof Error ? error.message : "알 수 없는 오류", data: null });
    }
  };

  return (
    <div className="space-y-10">
      {sharedId && <SharedCourse id={sharedId} season={sharedSeason} />}

      <Loadable {...info}>
        {({ questions, notice, source }) => {
          const done = questions.every((q) => answer[q.key as keyof NoteTripAnswer]);
          return (
            <section className="space-y-4">
              <p className="flex items-start gap-2 rounded-card bg-surface p-4 text-sm">
                <Bus size={18} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                {notice}
              </p>
              <div className="space-y-5 rounded-card border border-line bg-surface p-5 md:p-8">
                {questions.map((q, index) => {
                  const key = q.key as keyof NoteTripAnswer;
                  return (
                    <fieldset key={q.key} className="space-y-2">
                      <legend className="font-semibold">
                        {index + 1}. {q.question}
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={answer[key] === option.value}
                            onClick={() => setAnswer({ ...answer, [key]: option.value })}
                            className={chip(answer[key] === option.value)}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  );
                })}
                <button
                  type="button"
                  disabled={!done}
                  onClick={submit}
                  className="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  코스 추천받기
                </button>
              </div>
              <SourceLink source={source} />
            </section>
          );
        }}
      </Loadable>

      {result && (
        <Loadable {...result}>
          {(data) => (
            <section className="space-y-4" aria-live="polite">
              <h2 className="text-lg font-bold">추천 코스</h2>
              {data.tip && <p className="text-sm text-secondary">{data.tip}</p>}
              <CourseCard course={data.best} season={answer.season} highlight />
              <details className="rounded-card border border-line bg-surface p-4">
                <summary className="cursor-pointer font-semibold">다른 코스 {data.others.length}개 보기</summary>
                <div className="mt-4 space-y-4">
                  {data.others.map((course) => (
                    <CourseCard key={course.id} course={course} season={answer.season} />
                  ))}
                </div>
              </details>
            </section>
          )}
        </Loadable>
      )}

      {saved.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">저장한 코스</h2>
          <ul className="flex flex-wrap gap-2">
            {saved.map((c) => (
              <li key={`${c.id}-${c.season ?? ""}`}>
                <Link
                  href={`/trip?course=${encodeURIComponent(c.id)}${c.season ? `&season=${encodeURIComponent(c.season)}` : ""}`}
                  className="inline-block rounded-pill border border-line bg-surface px-3 py-1.5 text-sm hover:border-primary"
                >
                  {c.title}
                  {c.season ? ` · ${c.season}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
