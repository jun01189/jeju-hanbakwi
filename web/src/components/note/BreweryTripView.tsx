"use client";

// ⑤ 양조장 여행 — 양조장을 찾는 손님에게 필요한 여섯 가지(출발지 · 시간 · 하고 싶은 것 · 궁금한 술 · 요일 · 이동 방법)를 고르면
// 서버(POST /note/brewery-trip)가 운영이 확인된 제주 양조장만 이어 시간표가 있는 코스를 짜 줍니다.
// 고른 조건은 주소(?start=…)에 담아, 그 주소를 공유 · 저장하면 같은 코스가 다시 열립니다.
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Route } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useNoteBreweryTrip, useSavedCourses } from "@/hooks/useNote";
import { postNoteBreweryTrip } from "@/lib/api";
import { parseTripQuery, TRIP_KEYS, tripQuery } from "@/lib/note/pure";
import type { NoteBreweryTripAnswer, NoteBreweryTripInfo } from "@/lib/types";
import { BreweryTripCourse } from "./BreweryTripCourse";

type Answer = Partial<Record<keyof NoteBreweryTripAnswer, string>>;

function TripResult({ answer, query }: { answer: NoteBreweryTripAnswer; query: string }) {
  const state = useApi(`note:brewery-trip:${query}`, () => postNoteBreweryTrip(answer));
  return (
    <Loadable {...state} empty="조건에 맞는 양조장을 찾지 못했어요. 조건을 바꿔 보세요.">
      {(plan) => <BreweryTripCourse plan={plan} query={query} />}
    </Loadable>
  );
}

function TripForm({ info, initial }: { info: NoteBreweryTripInfo; initial: Answer }) {
  const router = useRouter();
  const pathname = usePathname();
  const [answer, setAnswer] = useState<Answer>(initial);
  const complete = (a: Answer) => TRIP_KEYS.every((key) => a[key]);
  // 주소로 들어와 조건이 다 있으면 바로 코스를 보여 줍니다
  const [submitted, setSubmitted] = useState<string | null>(complete(initial) ? tripQuery(initial) : null);

  const submit = () => {
    const query = tripQuery(answer);
    setSubmitted(query);
    router.replace(`${pathname}?${query}`, { scroll: false });
  };

  return (
    <div className="space-y-8">
      <section className="space-y-5 rounded-card border border-line bg-surface p-5 shadow-sm md:p-8">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Brewery Trip</p>
          <h2 className="text-xl font-bold">나에게 맞는 양조장 코스 만들기</h2>
          <p className="text-sm text-muted">운영이 확인된 제주 양조장 {info.total}곳으로, 이동 시간과 방문 시간을 넣어 하루 일정을 짜 드려요.</p>
        </div>
        {info.questions.map((q, index) => (
          <fieldset key={q.key} className="space-y-2">
            <legend className="font-semibold">
              {index + 1}. {q.question}
            </legend>
            {q.hint && <p className="text-xs text-muted">{q.hint}</p>}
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
          disabled={!complete(answer)}
          onClick={submit}
          className="inline-flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Route size={16} aria-hidden="true" /> 코스 만들기
        </button>
        <p className="text-xs text-muted">{info.notice}</p>
      </section>

      {submitted && <TripResult key={submitted} query={submitted} answer={Object.fromEntries(new URLSearchParams(submitted)) as NoteBreweryTripAnswer} />}
    </div>
  );
}

export function BreweryTripView() {
  const info = useNoteBreweryTrip();
  const params = useSearchParams();
  const saved = useSavedCourses();

  return (
    <div className="space-y-10">
      <Loadable {...info}>
        {(data) => {
          const allowed = Object.fromEntries(data.questions.map((q) => [q.key, q.options.map((o) => o.value)]));
          return <TripForm info={data} initial={parseTripQuery(params, allowed)} />;
        }}
      </Loadable>

      {saved.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">저장한 코스</h2>
          <ul className="flex flex-wrap gap-2">
            {saved.map((c) => (
              <li key={c.id}>
                <Link href={`/trip?${c.id}`} className="inline-block rounded-pill border border-line bg-surface px-3 py-1.5 text-sm hover:border-primary">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
