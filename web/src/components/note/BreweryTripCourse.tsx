"use client";

// 양조장 여행 코스 한 장 — 시간표(출발 → 이동 → 양조장 → 점심 → … → 돌아오기)와 코스 지도.
// 양조장마다 손님에게 필요한 것: 대표 사진(TourAPI, 없으면 카카오 로드뷰) · 방문 시간 · 고른 까닭 · 할 수 있는 것(출처가 있는 것만)
// · 휴무 · 빚는 술 · 주소 · 전화(방문 전 확인) · 길찾기.
import { useMemo, useState } from "react";
import { Car, Clock, ExternalLink, MapPin, Navigation, Phone, UtensilsCrossed } from "lucide-react";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { formatMinutes, kakaoDirectionsUrl, routeEmbedUrl } from "@/lib/note/pure";
import type { NoteBreweryTripPlan, NoteBreweryTripStop, NoteTripBrewery } from "@/lib/types";
import { KakaoNearbyMap } from "./KakaoNearbyMap";
import { KakaoRoadview } from "./KakaoRoadview";

/** 양조장 대표 사진 — 한국관광공사 TourAPI 사진이 있으면 그 사진(출처 · 공공누리 유형을 함께),
 * 없거나 사진 주소가 깨지면 그 위치의 카카오 로드뷰, 카카오도 못 불러오면 안내만 보여 줍니다 */
function BreweryPhoto({ place }: { place: NoteTripBrewery }) {
  const [broken, setBroken] = useState(false);
  const box = "h-44 w-full rounded-lg md:h-52";
  if (place.photo && !broken) {
    return (
      <figure className="space-y-1">
        <img src={place.photo.url} alt={`${place.name} 사진`} loading="lazy" onError={() => setBroken(true)} className={`${box} border border-line bg-sand object-cover`} />
        <figcaption className="text-[0.7rem] text-muted">
          사진: {place.photo.source_label} · {place.photo.license}
        </figcaption>
      </figure>
    );
  }
  return <RoadviewPhoto place={place} box={box} />;
}

function RoadviewPhoto({ place, box }: { place: NoteTripBrewery; box: string }) {
  const kakao = useKakaoMaps();
  if (kakao.status === "ready") return <KakaoRoadview maps={kakao.maps} lat={place.lat} lng={place.lng} name={place.name} className={box} />;
  if (kakao.status === "loading") return <div className={`${box} animate-pulse bg-sand`} aria-label="거리 사진 불러오는 중" />;
  return (
    <div className={`${box} flex flex-col items-center justify-center gap-1 bg-sand text-sm text-muted`}>
      <MapPin size={18} aria-hidden="true" /> 카카오 거리 사진을 불러오지 못했어요.
    </div>
  );
}

function RouteMap({ plan, selectedId, onSelect }: { plan: NoteBreweryTripPlan; selectedId: string; onSelect: (id: string) => void }) {
  const kakao = useKakaoMaps();
  const places = useMemo(() => plan.stops.map((s) => s.place), [plan]);
  const origin = useMemo(() => ({ lat: plan.start.lat, lng: plan.start.lng, label: plan.start.label }), [plan]);

  if (kakao.status === "ready") {
    return <KakaoNearbyMap maps={kakao.maps} origin={origin} places={places} selectedId={selectedId} onSelect={onSelect} route />;
  }
  if (kakao.status === "loading") return <div className="h-72 w-full animate-pulse bg-sand lg:h-[26rem]" aria-label="지도 불러오는 중" />;
  return <iframe title={`${plan.title} 지도`} src={routeEmbedUrl([origin, ...places])} className="h-72 w-full lg:h-[26rem]" loading="lazy" />;
}

function Leg({ minutes, km, from, to }: { minutes: number; km: number; from: { name: string; lat: number; lng: number }; to: { name: string; lat: number; lng: number } }) {
  return (
    <li className="flex items-center gap-2 py-1 pl-4 text-xs text-muted">
      <Car size={14} aria-hidden="true" />
      <span>
        약 {formatMinutes(minutes)} · {km}km
      </span>
      <a href={kakaoDirectionsUrl(from, to)} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive underline-offset-2 hover:underline">
        카카오맵 길찾기
      </a>
    </li>
  );
}

function StopCard({ stop, index, plan, active, onSelect }: { stop: NoteBreweryTripStop; index: number; plan: NoteBreweryTripPlan; active: boolean; onSelect: () => void }) {
  const p = stop.place;
  return (
    <li className={`space-y-3 rounded-card border bg-surface p-4 transition-colors md:p-5 ${active ? "border-primary shadow-sm" : "border-line"}`}>
      <BreweryPhoto place={p} />
      <button type="button" onClick={onSelect} aria-pressed={active} className="flex w-full items-start gap-4 text-left">
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-pill bg-primary px-2.5 py-0.5 font-serif text-white">{index + 1}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary">
              <Clock size={13} aria-hidden="true" /> {stop.arrive} – {stop.leave}
            </span>
            <span className="text-xs text-muted">{p.area}</span>
          </span>
          <span className="block text-lg font-bold">{p.name}</span>
          {stop.reasons.length > 0 && (
            <span className="flex flex-wrap gap-1.5">
              {stop.reasons.map((r) => (
                <span key={r} className="rounded-pill bg-sand px-2 py-0.5 text-xs text-ink">
                  {r}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>

      <dl className="mt-3 grid gap-1.5 text-sm">
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">할 수 있는 것</dt>
          <dd>{p.activities.length ? p.activities.map((a) => plan.activity_labels[a]).join(" · ") : <span className="text-primary-dark">{plan.unknown_visit}</span>}</dd>
        </div>
        {p.closed_days.length > 0 && (
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 whitespace-nowrap text-muted">휴무</dt>
            <dd>매주 {p.closed_days.join(", ")}요일 (알려진 정보)</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">빚는 술</dt>
          <dd>
            {p.drinks.join(", ")}
            {p.drink_types.length > 0 && <span className="text-muted"> ({p.drink_types.map((t) => plan.drink_type_labels[t]).join(" · ")})</span>}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">주소</dt>
          <dd className="flex items-start gap-1 break-keep">
            <MapPin size={13} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
            <span>
              {p.address}
              {p.address_note && <span className="block text-xs text-muted">※ {p.address_note}</span>}
            </span>
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <a href={`tel:${p.phone.replace(/[^0-9]/g, "")}`} className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1.5 font-semibold hover:border-primary">
          <Phone size={12} aria-hidden="true" /> {p.phone} · 방문 전 확인
        </a>
        {p.visit_source?.url && (
          <a href={p.visit_source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-1 py-1.5 text-muted underline-offset-2 hover:underline">
            방문 정보: {p.visit_source.label} <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
        <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-1 py-1.5 text-muted underline-offset-2 hover:underline">
          주소 출처: {p.source_label} <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}

export function BreweryTripCourse({ plan }: { plan: NoteBreweryTripPlan }) {
  const [selectedId, setSelectedId] = useState(plan.stops[0]?.place.id ?? "");
  const start = { name: plan.start.label, lat: plan.start.lat, lng: plan.start.lng };

  return (
    <section className="space-y-5" aria-live="polite">
      <header className="space-y-3">
        <h2 className="text-2xl font-bold">{plan.title}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span>양조장 {plan.stops.length}곳</span>
          <span>총 이동 약 {plan.total_km}km</span>
          <span>
            10:00 출발 → {plan.stops.at(-1)?.leave ?? "10:00"} 마지막 방문 끝
          </span>
        </p>
        <ul className="space-y-1.5">
          {plan.notices.map((n, i) => (
            <li key={n} className={`rounded-card p-3 text-sm ${i === 0 ? "border border-primary/40 bg-white font-semibold text-primary-dark" : "bg-sand"}`}>
              {n}
            </li>
          ))}
        </ul>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <ol className="space-y-1">
          <li className="flex items-center gap-2 text-sm font-semibold">
            <span className="rounded-pill bg-olive px-2.5 py-0.5 text-white">출발</span> 10:00 · {plan.start.label}
          </li>
          {plan.stops.map((stop, i) => {
            const prev = i === 0 ? start : { name: plan.stops[i - 1].place.name, lat: plan.stops[i - 1].place.lat, lng: plan.stops[i - 1].place.lng };
            return (
              <li key={stop.place.id} className="list-none space-y-1">
                <ol className="space-y-1">
                  <Leg minutes={stop.travel_min} km={stop.travel_km} from={prev} to={stop.place} />
                  <StopCard stop={stop} index={i} plan={plan} active={stop.place.id === selectedId} onSelect={() => setSelectedId(stop.place.id)} />
                  {stop.lunch_after && (
                    <li className="flex items-center gap-2 py-2 pl-4 text-sm text-muted">
                      <UtensilsCrossed size={14} aria-hidden="true" /> 점심 · 1시간 (양조장 근처 식당)
                    </li>
                  )}
                </ol>
              </li>
            );
          })}
          {plan.stops.length > 0 && (
            <li className="flex flex-wrap items-center gap-2 pl-4 pt-1 text-xs text-muted">
              <Car size={14} aria-hidden="true" /> 출발지({plan.start.label})로 돌아오면 약 {formatMinutes(plan.back_min)} · {plan.back_km}km (도착 약 {plan.end_time})
            </li>
          )}
        </ol>

        <div className="space-y-3 lg:sticky lg:top-28 lg:self-start">
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <RouteMap plan={plan} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {plan.stops[0] && (
              <a
                href={kakaoDirectionsUrl(start, plan.stops[0].place)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-pill bg-olive px-4 py-2 text-sm font-semibold text-white hover:bg-olive-dark"
              >
                <Navigation size={14} aria-hidden="true" /> 첫 양조장까지 길찾기
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
