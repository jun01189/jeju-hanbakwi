"use client";

// 양조장 여행 결과 — 가기 좋은 양조장 한 곳(크게), 들른 뒤 가볼 만한 명소, 다른 후보(작게), 그리고 지도.
// 손님은 보통 양조장을 한 곳만 들르므로 여러 곳을 잇는 시간표는 두지 않습니다.
// 양조장마다 손님에게 필요한 것: 차로 걸리는 시간 · 고른 까닭 · 할 수 있는 것(출처가 있는 것만)
// · 휴무 · 빚는 술 · 주소 · 전화(방문 전 확인) · 길찾기.
// 지역으로 찾았으면(mode=region) 손님 위치를 모르므로 거리 · 시간을 빼고, 길찾기도 도착지만 넘깁니다.
// 양조장 칸에는 사진을 넣지 않습니다(가게 자체의 자유 이용 사진이 없음). 사진은 '가볼 만한 곳' 명소에만 씁니다.
// 명소 사진은 위키미디어 공용(CC · 퍼블릭 도메인) — 라이선스를 지키려고 찍은 사람 · 라이선스 · 출처를 사진마다 적습니다.
import { useMemo, useState } from "react";
import { Car, ExternalLink, MapPin, Navigation, Phone } from "lucide-react";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { useT } from "@/hooks/useI18n";
import { directionsEmbedUrl, kakaoDirectionsUrl, kakaoToUrl } from "@/lib/note/pure";
import type { NoteBreweryTripPlan, NoteBreweryTripVisit, NoteTripSpot } from "@/lib/types";
import { KakaoNearbyMap } from "./KakaoNearbyMap";

function TripMap({ plan, selectedId, onSelect }: { plan: NoteBreweryTripPlan; selectedId: string; onSelect: (id: string) => void }) {
  const t = useT();
  const kakao = useKakaoMaps();
  const places = useMemo(() => [plan.pick, ...plan.others].map((v) => v.place), [plan]);
  // 지역으로 찾았으면 출발점이 없으니 지도에 찍지 않습니다(지역 가운데는 손님 위치가 아님)
  const origin = useMemo(
    () => (plan.mode === "gps" ? { lat: plan.start.lat, lng: plan.start.lng, label: plan.start.label } : null),
    [plan],
  );
  const spots = plan.spots;
  const selected = places.find((p) => p.id === selectedId) ?? places[0];

  if (kakao.status === "ready") {
    return <KakaoNearbyMap maps={kakao.maps} origin={origin} places={places} selectedId={selectedId} onSelect={onSelect} spots={spots} />;
  }
  if (kakao.status === "loading") return <div className="h-72 w-full animate-pulse bg-sand lg:h-[26rem]" aria-label={t.trip.mapLoading} />;
  return <iframe title={t.trip.mapTitle(selected.name)} src={directionsEmbedUrl(origin ?? selected, selected)} className="h-72 w-full lg:h-[26rem]" loading="lazy" />;
}

/** 내 위치에서 차로 걸리는 거리 · 시간 + 머무는 시간. 지역으로 찾았으면 머무는 시간만 */
function TravelLine({ visit }: { visit: NoteBreweryTripVisit }) {
  const t = useT();
  const stay = t.trip.stay(t.trip.duration(Math.floor(visit.stay_min / 60), visit.stay_min % 60));
  if (visit.travel_km === null || visit.travel_min === null) {
    return <span className="block text-sm text-muted">{stay}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 text-sm text-primary">
      <Car size={14} aria-hidden="true" />
      <span className="font-semibold">
        {t.trip.travel(String(visit.travel_km), t.trip.duration(Math.floor(visit.travel_min / 60), visit.travel_min % 60))}
      </span>
      <span className="text-muted">{stay}</span>
    </span>
  );
}

/** 길찾기 주소: 내 위치로 찾았으면 출발지 → 양조장, 지역이면 도착지만(출발지는 카카오맵이 정함) */
function directionsUrl(plan: NoteBreweryTripPlan, to: { name: string; lat: number; lng: number }): string {
  if (plan.mode !== "gps") return kakaoToUrl(to);
  return kakaoDirectionsUrl({ name: plan.start.label, lat: plan.start.lat, lng: plan.start.lng }, to);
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
  const t = useT();
  return (
    <a href={`tel:${phone.replace(/[^0-9]/g, "")}`} className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1.5 font-semibold hover:border-primary">
      <Phone size={12} aria-hidden="true" /> {t.trip.phoneCheck(phone)}
    </a>
  );
}

/** 사진 아래 출처 한 줄 — CC 라이선스는 찍은 사람 · 라이선스 · 출처를 밝혀야 합니다 */
function PhotoCredit({ photo }: { photo: NoteTripSpot["photo"] }) {
  const t = useT();
  return (
    <a href={photo.source_url} target="_blank" rel="noopener noreferrer" className="block truncate text-[0.7rem] text-muted underline-offset-2 hover:underline">
      {t.trip.photoCredit(photo.credit, photo.license)}
    </a>
  );
}

/** 양조장에 들른 뒤 가볼 만한 곳 — 사진 · 한 줄 소개 · 양조장에서 걸리는 시간 · 길찾기 */
function SpotCard({ spot, from }: { spot: NoteTripSpot; from: { name: string; lat: number; lng: number } }) {
  const t = useT();
  return (
    <li className="flex overflow-hidden rounded-card border border-line bg-surface">
      <img src={spot.photo.url} alt={t.trip.spotAlt(spot.name)} loading="lazy" className="w-28 shrink-0 object-cover sm:w-44" />
      <div className="min-w-0 flex-1 space-y-1.5 p-3">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold">{spot.name}</span>
          <span className="text-xs text-muted">{spot.area}</span>
        </p>
        <p className="text-sm leading-relaxed text-ink">{spot.intro}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-semibold text-primary">{t.trip.spotDrive(t.trip.duration(Math.floor(spot.travel_min / 60), spot.travel_min % 60))}</span>
          <a href={kakaoDirectionsUrl(from, spot)} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive underline-offset-2 hover:underline">
            {t.trip.kakaoDirections}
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
  const t = useT();
  const p = visit.place;
  return (
    <article className={`space-y-3 rounded-card border bg-surface p-4 shadow-sm md:p-5 ${active ? "border-primary" : "border-line"}`}>
      <button type="button" onClick={onSelect} aria-pressed={active} className="block w-full space-y-1.5 text-left">
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-pill bg-primary px-2.5 py-0.5 font-semibold text-white">{t.trip.recommended}</span>
          <span className="text-xs text-muted">{p.area}</span>
        </span>
        <span className="block text-xl font-bold">{p.name}</span>
        <TravelLine visit={visit} />
        <Reasons reasons={visit.reasons} />
      </button>

      <dl className="grid gap-1.5 text-sm">
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">{t.trip.activities}</dt>
          <dd>{p.activities.length ? p.activities.map((a) => plan.activity_labels[a]).join(" · ") : <span className="text-primary-dark">{plan.unknown_visit}</span>}</dd>
        </div>
        {p.closed_days.length > 0 && (
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 whitespace-nowrap text-muted">{t.trip.closed}</dt>
            <dd>{t.trip.closedDays(p.closed_days.map((day) => t.trip.dayNames[day] ?? day).join(", "))}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">{t.trip.drinks}</dt>
          <dd>
            {p.drinks.join(", ")}
            {p.drink_types.length > 0 && <span className="text-muted"> ({p.drink_types.map((dt) => plan.drink_type_labels[dt]).join(" · ")})</span>}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 shrink-0 whitespace-nowrap text-muted">{t.trip.address}</dt>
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
          href={directionsUrl(plan, p)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-pill bg-olive px-4 py-2 text-sm font-semibold text-white hover:bg-olive-dark"
        >
          <Navigation size={14} aria-hidden="true" /> {t.trip.kakaoDirections}
        </a>
        <PhoneLink phone={p.phone} />
      </div>
      <div className="flex flex-wrap gap-x-3 text-xs text-muted">
        {p.visit_source?.url && (
          <a href={p.visit_source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
            {t.trip.visitInfo(p.visit_source.label)} <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
        <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
          {t.trip.addressSource(p.source_label)} <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

/** 다른 후보 — 이름 · 거리 · 고른 까닭 · 전화 · 길찾기만 짧게 */
function OtherCard({ visit, plan, active, onSelect }: CardProps) {
  const t = useT();
  const p = visit.place;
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
        <a href={directionsUrl(plan, p)} target="_blank" rel="noopener noreferrer" className="font-semibold text-olive underline-offset-2 hover:underline">
          {t.trip.kakaoDirections}
        </a>
      </div>
    </li>
  );
}

export function BreweryTripResult({ plan }: { plan: NoteBreweryTripPlan }) {
  const t = useT();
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
              <h3 className="font-semibold">{t.trip.spotsHeading(plan.pick.place.name)}</h3>
              <ul className="space-y-3">
                {plan.spots.map((spot) => (
                  <SpotCard key={spot.id} spot={spot} from={plan.pick.place} />
                ))}
              </ul>
              <p className="text-xs text-muted">{plan.spot_note}</p>
            </div>
          )}
          <div className="space-y-2">
            <h3 className="font-semibold">{t.trip.others}</h3>
            {plan.others.length > 0 ? (
              <ul className="space-y-2">
                {plan.others.map((v) => (
                  <OtherCard key={v.place.id} visit={v} plan={plan} active={selectedId === v.place.id} onSelect={select(v.place.id)} />
                ))}
              </ul>
            ) : (
              <p className="rounded-card bg-sand p-3 text-sm text-muted">
                {plan.mode === "gps" ? t.trip.noOthersGps : t.trip.noOthersRegion}
              </p>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <TripMap plan={plan} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <p className="mt-2 text-xs text-muted">
            {plan.mode === "gps" ? t.trip.mapHintGps : ""}{t.trip.mapHint}
          </p>
        </div>
      </div>
    </section>
  );
}
