"use client";

// ⑤ 양조장 여행 — 세 가지(어디에서 · 무엇을 · 어떤 술)만 고르고 버튼을 누르면
// 가기 좋은 양조장 한 곳과 다른 후보를 서버(POST /note/brewery-trip)가 골라 줍니다.
// '현재 내 위치 사용'이면 버튼을 눌렀을 때만 위치를 묻고 약 100m 단위로 줄여 보냅니다(저장 안 함) — 거리 · 시간이 함께 나옵니다.
// GPS 를 못 쓰면 그때만 출발점을 고르게 합니다. 지역을 고르면 위치를 묻지 않고, 거리 · 시간도 보여 주지 않습니다.
import { useState } from "react";
import { LocateFixed, Search } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useLang, useT } from "@/hooks/useI18n";
import { useNoteBreweryTrip } from "@/hooks/useNote";
import { postNoteBreweryTrip } from "@/lib/api";
import type { NoteBreweryTripAnswer, NoteBreweryTripChoice, NoteBreweryTripInfo } from "@/lib/types";
import { BreweryTripResult } from "./BreweryTripResult";

type Choice = Partial<NoteBreweryTripChoice>;

function TripResult({ answer }: { answer: NoteBreweryTripAnswer }) {
  const t = useT();
  const lang = useLang();
  const state = useApi(`note:brewery-trip:${lang}:${JSON.stringify(answer)}`, () => postNoteBreweryTrip(answer, lang));
  return (
    <Loadable {...state} empty={t.trip.emptyResult}>
      {(plan) => <BreweryTripResult plan={plan} />}
    </Loadable>
  );
}

function TripForm({ info }: { info: NoteBreweryTripInfo }) {
  const t = useT();
  const [choice, setChoice] = useState<Choice>({});
  const [submitted, setSubmitted] = useState<NoteBreweryTripChoice | null>(null);
  const [startId, setStartId] = useState<string | null>(null);
  const { state: geo, locate } = useGeolocation();
  const complete = info.questions.every((q) => choice[q.key]);

  const byGps = choice.where === "gps";

  const submit = () => {
    setSubmitted(choice as NoteBreweryTripChoice);
    setStartId(null);
    if (byGps) locate(); // 지역을 고르면 위치를 묻지 않습니다
  };

  // 출발지: 지역이면 보내지 않음. 내 위치면 찾은 위치, 못 찾았으면 손님이 고른 출발점
  const submittedGps = submitted?.where === "gps";
  const origin = !submittedGps
    ? {}
    : geo.status === "ok"
      ? { lat: geo.lat, lng: geo.lng }
      : startId
        ? { start: startId }
        : null;

  return (
    <div className="space-y-8">
      <section className="space-y-5 rounded-card border border-line bg-surface p-5 shadow-sm md:p-8">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Brewery Trip</p>
          <h2 className="text-xl font-bold">{t.trip.heading}</h2>
          <p className="text-sm text-muted">{t.trip.intro}</p>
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
                  aria-pressed={choice[q.key] === option.value}
                  onClick={() => setChoice({ ...choice, [q.key]: option.value })}
                  className={chip(choice[q.key] === option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          disabled={!complete || (byGps && geo.status === "locating")}
          onClick={submit}
          className="inline-flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          {byGps ? <LocateFixed size={16} aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
          {!byGps ? t.trip.findByRegion : geo.status === "locating" ? t.trip.locating : t.trip.findByGps}
        </button>
        <p className="text-xs text-muted">{info.notice}</p>
      </section>

      {submittedGps && "message" in geo && !startId && (
        <section className="space-y-3 rounded-card border border-line bg-surface p-5">
          <p className="text-sm text-primary-dark">{geo.message}</p>
          <div className="flex flex-wrap gap-2">
            {info.start_points.map((s) => (
              <button key={s.id} type="button" onClick={() => setStartId(s.id)} className={chip(false)}>
                {s.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {submitted && origin && <TripResult answer={{ ...submitted, ...origin }} />}
    </div>
  );
}

export function BreweryTripView() {
  const info = useNoteBreweryTrip();
  return <Loadable {...info}>{(data) => <TripForm info={data} />}</Loadable>;
}
