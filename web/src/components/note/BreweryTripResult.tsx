"use client";

// 양조장 여행 결과 — 가기 좋은 양조장 한 곳(크게), 들른 뒤 가볼 만한 명소, 다른 후보(작게), 그리고 지도.
// 손님은 보통 양조장을 한 곳만 들르므로 여러 곳을 잇는 시간표는 두지 않습니다.
// 양조장마다 손님에게 필요한 것: 차로 걸리는 시간 · 고른 까닭 · 할 수 있는 것(출처가 있는 것만)
// · 휴무 · 빚는 술 · 주소 · 전화(방문 전 확인) · 길찾기.
// 양조장 가게 사진은 자유 이용(공공누리 · CC) 사진이 없어 넣지 않고, 가장 가까운 명소 사진을 "근처 명소"라고 밝혀 대표 사진으로 씁니다.
// 명소 사진은 위키미디어 공용(CC · 퍼블릭 도메인) — 라이선스를 지키려고 찍은 사람 · 라이선스 · 출처를 사진마다 적습니다.
import { useMemo, useState } from "react";
import { Car, ExternalLink, MapPin, Navigation, Phone } from "lucide-react";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { directionsEmbedUrl, formatMinutes, kakaoDirectionsUrl } from "@/lib/note/pure";
import type { NoteBreweryTripPlan, NoteBreweryTripVisit, NoteTripSpot } from "@/lib/types";
import { KakaoNearbyMap } from "./KakaoNearbyMap";

function TripMap({ plan, selectedId, onSelect }: { plan: NoteBreweryTripPlan; selectedId: string; onSelect: (id: string) => void }) {
  const kakao = useKakaoMaps();
  const places = useMemo(() => [plan.pick, ...plan.others].map((v) => v.place), [plan]);
  const origin = useMemo(() => ({ lat: plan.start.lat, lng: plan.start.lng, label: plan.start.label }), [plan]);
  const spots = plan.spots;
  const selected = places.find((p) => p.id === selectedId) ?? places[0];

  if (kakao.status === "ready") {
    return <KakaoNearbyMap maps={kakao.maps} origin={origin} places={places} selectedId={selectedId} onSelect={onSelect} spots={spots} />;
  }
  if (kakao.status === "loading") return <div className="h-72 w-full animate-pulse bg-sand lg:h-[26rem]" aria-label="지도 불러오는 중" />;
  return <iframe title={`${selected.name} 가는 길 지도`} src={directionsEmbedUrl(origin, selected)} className="h-72 w-full lg:h-[26rem]" loading="lazy" />;
}

/** 출발지에서 차로 걸리는 시간 · 거리 + 머무는 시간 */
function TravelLine({ visit }: { visit: NoteBreweryTripVisit }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 text-sm text-primary">
      <Car size={14} aria-hidden="true" />
      <span className="font-semibold">차로 약 {formatMinutes(visit.travel_min)}</span>
      <span className="text-muted">
        {visit.travel_km}km · 머무는 시간 약 {formatMinutes(visit.stay_min)}
      </span>
    </span>
  );
}

function Reasons({ reasons }: { reasons: string[] }) {
  if (reasons.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1.5">
      {reasons.map((r) => (
        <span key={r} className="rounded-pill bg-sand px-2 py-0.5 text-xs text-ink">
          {r}
        </span>
      ))}
    </span>
  );
}

function PhoneLink({ phone }: { phone: string }) {
  return (
    <a href={`tel:${phone.replace(/[^0-9]/g, "")}`} className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1.5 font-semibold hover:border-primary">
      <Phone size={12} aria-hidden="true" /> {phone} · 방문 전 확인
    </a>
  );
}

/** 사진 아래 출처 한 줄 — CC 라이선스는 찍은 사람 · 라이선스 · 출처를 밝혀야 합니다 */
function PhotoCredit({ photo }: { photo: NoteTripSpot["photo"] }) {
  return (
    <a href={photo.source_url} target="_blank" rel="noopener noreferrer" className="block truncate text-[0.7rem] text-muted underline-offset-2 hover:underline">
      사진: {photo.credit} · {photo.license} · 위키미디어 공용
    </a>
  );
}

/** 추천 카드 맨 위 대표 사진 — 양조장이 아니라 가장 가까운 명소임을 사진 위에 밝힙니다 */
function HeroPhoto({ spot }: { spot: NoteTripSpot }) {
  return (
    <figure className="space-y-1">
      <div className="relative overflow-hidden rounded-lg">
        <img src={spot.photo.url} alt={`${spot.name} 풍경`} className="h-48 w-full object-cover md:h-60" />
        <figcaption className="absolute bottom-2 left-2 rounded-pill bg-black/60 px-3 py-1 text-xs font-semibold text-white">
          근처 명소 · {spot.name} · 양조장에서 차로 약 {formatMinutes(spot.travel_min)}
        </figcaption>
      </div>
      <PhotoCredit photo={spot.photo} />
    </figure>
  );
}

/** 양조장에 들른 뒤 가볼 만한 곳 — 사진 · 한 줄 소개 · 양조장에서 걸리는 시간 · 길찾기 */
function SpotCard({ spot, from }: { spot: NoteTripSpot; from: { name: string; lat: number; lng: number } }) {
  return (
    <li className="flex overflow-hidden rounded-card border border-line bg-surface">
      <img src={spot.photo.url} alt={`${spot.name} 풍경`} loading="lazy" className="w-28 shrink-0 object-cover sm:w-44" />
      <div className="min-w-0 flex-1 space-y-1.5 p-3">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold">{spot.name}</span>
          <span className="text-xs text-muted">{spot.area}</span>
        </p>
        <p className="text-sm leading-relaxed text-ink">{spot.intro}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-semibold text-primary">양조장에서 차로 약 {formatMinutes(spot.travel_min)}</span>
          <a href={kakaoDirectionsUrl(from, spot)} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive underline-offset-2 hover:underline">
            카카오맵 길찾기
          </a>
        </p>
        <PhotoCredit photo={spot.photo} />
      </div>
    </li>
  );
}

type CardProps = { visit: NoteBreweryTripVisit; plan: NoteBreweryTripPlan; active: boolean; onSelect: () => void };

/** 추천 한 곳 — 손님이 가기 전에 알아야 할 것을 모두 보여 줍니다 */
function PickCard({ visit, plan, active, onSelect }: CardProps) {
  const p = visit.place;
  const start = { name: plan.start.label, lat: plan.start.lat, lng: plan.start.lng };
  return (
    <article className={`space-y-3 rounded-card border bg-surface p-4 shadow-sm md:p-5 ${active ? "border-primary" : "border-line"}`}>
      {plan.spots[0] && <HeroPhoto spot={plan.spots[0]} />}
      <button type="button" onClick={onSelect} aria-pressed={active} className="block w-full space-y-1.5 text-left">
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-pill bg-primary px-2.5 py-0.5 font-semibold text-white">추천</span>
          <span className="text-xs text-muted">{p.area}</span>
        </span>
        <span className="block text-xl font-bold">{p.name}</span>
        <TravelLine visit={visit} />
        <Reasons reasons={visit.reasons} />
      </button>

      <dl className="grid gap-1.5 text-sm">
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

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <a
          href={kakaoDirectionsUrl(start, p)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-pill bg-olive px-4 py-2 text-sm font-semibold text-white hover:bg-olive-dark"
        >
          <Navigation size={14} aria-hidden="true" /> 카카오맵 길찾기
        </a>
        <PhoneLink phone={p.phone} />
      </div>
      <div className="flex flex-wrap gap-x-3 text-xs text-muted">
        {p.visit_source?.url && (
          <a href={p.visit_source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
            방문 정보: {p.visit_source.label} <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
        <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
          주소 출처: {p.source_label} <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

/** 다른 후보 — 이름 · 거리 · 고른 까닭 · 전화 · 길찾기만 짧게 */
function OtherCard({ visit, plan, active, onSelect }: CardProps) {
  const p = visit.place;
  const start = { name: plan.start.label, lat: plan.start.lat, lng: plan.start.lng };
  return (
    <li className={`space-y-2 rounded-card border bg-surface p-4 ${active ? "border-primary" : "border-line"}`}>
      <button type="button" onClick={onSelect} aria-pressed={active} className="block w-full space-y-1 text-left">
        <span className="flex flex-wrap items-baseline gap-2">
          <span className="font-bold">{p.name}</span>
          <span className="text-xs text-muted">{p.area}</span>
        </span>
        <TravelLine visit={visit} />
        <Reasons reasons={visit.reasons} />
      </button>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <PhoneLink phone={p.phone} />
        <a href={kakaoDirectionsUrl(start, p)} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive underline-offset-2 hover:underline">
          카카오맵 길찾기
        </a>
      </div>
    </li>
  );
}

export function BreweryTripResult({ plan }: { plan: NoteBreweryTripPlan }) {
  const [selectedId, setSelectedId] = useState(plan.pick.place.id);
  const select = (id: string) => () => setSelectedId(id);

  return (
    <section className="space-y-5" aria-live="polite">
      <header className="space-y-3">
        <h2 className="text-2xl font-bold">{plan.title}</h2>
        <ul className="space-y-1.5">
          {plan.notices.map((n, i) => (
            <li key={n} className={`rounded-card p-3 text-sm ${i === 0 ? "border border-primary/40 bg-white font-semibold text-primary-dark" : "bg-sand"}`}>
              {n}
            </li>
          ))}
        </ul>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <PickCard visit={plan.pick} plan={plan} active={selectedId === plan.pick.place.id} onSelect={select(plan.pick.place.id)} />
          {plan.spots.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold">{plan.pick.place.name}에 들른 뒤 가볼 만한 곳</h3>
              <ul className="space-y-3">
                {plan.spots.map((spot) => (
                  <SpotCard key={spot.id} spot={spot} from={plan.pick.place} />
                ))}
              </ul>
              <p className="text-xs text-muted">{plan.spot_note}</p>
            </div>
          )}
          <div className="space-y-2">
            <h3 className="font-semibold">다른 후보</h3>
            {plan.others.length > 0 ? (
              <ul className="space-y-2">
                {plan.others.map((v) => (
                  <OtherCard key={v.place.id} visit={v} plan={plan} active={selectedId === v.place.id} onSelect={select(v.place.id)} />
                ))}
              </ul>
            ) : (
              <p className="rounded-card bg-sand p-3 text-sm text-muted">이 시간 안에는 다른 양조장이 없어요. 시간을 늘리면 후보가 더 나와요.</p>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <TripMap plan={plan} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <p className="mt-2 text-xs text-muted">지도의 번호를 누르면 그 양조장까지 점선으로 보여 줘요. 1이 추천, ★은 가볼 만한 곳이에요.</p>
        </div>
      </div>
    </section>
  );
}
