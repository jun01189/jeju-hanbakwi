"use client";

// ④ 제조 양조장 소개 및 방문 정보 — 기획안 4장. 자료는 서버(GET /note/brewery).
// 브랜드 이야기(타임라인) → 기업 정보 → 술이 만들어지는 과정 → 방문 정보(기업 확인 전이면 자리표시).
import { Bus, ExternalLink, Info } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useNoteBrewery } from "@/hooks/useNote";
import { orPending } from "@/lib/note/pure";
import { mapEmbedUrl } from "@/lib/sool/maps";

export function BreweryView() {
  const state = useNoteBrewery();

  return (
    <Loadable {...state}>
      {(b) => (
        <div className="space-y-10">
          <section className="space-y-4">
            <h2 className="text-xl font-bold">① 브랜드 이야기</h2>
            <div className="flex flex-wrap items-center gap-3 text-lg">
              {b.name_story.map((w, i) => (
                <span key={w.word} className="flex items-center gap-3">
                  {i > 0 && <span className="text-muted">+</span>}
                  <span className="rounded-card border border-line bg-surface px-4 py-2">
                    <strong className="text-primary">{w.word}</strong>
                    <span className="ml-2 text-sm text-muted">{w.meaning}</span>
                  </span>
                </span>
              ))}
            </div>
            <ol className="relative space-y-4 border-l-2 border-primary pl-6">
              {b.timeline.map((t) => (
                <li key={t.era} className="relative">
                  <span className="absolute -left-[33px] top-1 h-4 w-4 rounded-pill border-2 border-primary bg-surface" aria-hidden="true" />
                  <p className="text-xs font-semibold text-secondary">{t.era}</p>
                  <h3 className="font-bold">{t.title}</h3>
                  <p className="text-sm">{t.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold">② 기업 정보</h2>
            <dl className="divide-y divide-line rounded-card border border-line bg-surface">
              {b.company.map((row) => (
                <div key={row.label} className="grid grid-cols-[6rem_1fr] gap-3 px-4 py-3 text-sm">
                  <dt className="text-muted">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted">출처: {b.company_source}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold">③ 술이 만들어지는 과정</h2>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {b.process.map((s, i) => (
                <li key={s.step} className="rounded-card border border-line bg-surface p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary text-sm font-bold text-white">{i + 1}</span>
                  <h3 className="mt-2 font-bold">{s.step}</h3>
                  <p className="mt-1 text-sm text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted">{b.process_note}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold">④ 방문 정보</h2>
            <div className="space-y-2">
              {b.fixed_notices.map((n) => (
                <p key={n} className="flex items-start gap-2 rounded-card bg-surface p-3 text-sm">
                  <Info size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  {n}
                </p>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <dl className="divide-y divide-line rounded-card border border-line bg-surface text-sm">
                {(
                  [
                    ["운영 여부", b.visit.open],
                    ["운영시간", b.visit.hours],
                    ["예약 방법", b.visit.reservation],
                    ["체험 프로그램", b.visit.programs],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className={value ? "" : "text-primary-dark"}>{orPending(value)}</dd>
                  </div>
                ))}
                <div className="space-y-1 px-4 py-3">
                  <dt className="flex items-center gap-1 text-muted">
                    <Bus size={14} aria-hidden="true" /> 오시는 길 (대중교통)
                  </dt>
                  <dd>
                    {b.visit.transit}{" "}
                    <a href={b.visit.transit_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-secondary underline">
                      제주 버스정보 <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              </dl>
              <div className="overflow-hidden rounded-card border border-line bg-surface">
                <iframe title="탐라아라길 양조장이 있는 구좌읍 지도" src={mapEmbedUrl(b.visit.map_query, 12)} className="h-64 w-full" loading="lazy" />
                <p className="border-t border-line px-4 py-2 text-xs text-muted">구좌읍 일대 (상세 주소는 기업 확인 후 표시)</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {b.experiences.map((e) => (
                <article key={e.title} className="rounded-card border border-dashed border-secondary bg-surface p-4">
                  <h3 className="font-bold">{e.title}</h3>
                  <p className="mt-1 text-sm text-muted">{e.body}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </Loadable>
  );
}
