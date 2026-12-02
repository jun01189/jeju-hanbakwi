"use client";

// 내 위치로 찾기 — GPS(또는 고른 출발점)에서 가까운 제주 양조장을 서버(POST /note/shops/nearby)가 직선거리 순으로 골라 줍니다.
// 위치는 버튼을 눌렀을 때만 묻고, 약 100m 단위로 줄여 본문으로 보냅니다(저장하지 않음).
// 결과: 가까운 곳 목록(술 사진 · 거리 · 빚는 술 · 전화 · 위치 정확도) + 카카오 지도(못 쓰면 구글) · 고른 곳 거리 사진.
import { useMemo, useState } from "react";
import { ExternalLink, LocateFixed, MapPin, Navigation, Phone } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { useNoteNearbyInfo } from "@/hooks/useNote";
import { postNoteNearby } from "@/lib/api";
import { directionsEmbedUrl, formatDistance, kakaoDirectionsUrl } from "@/lib/note/pure";
import type { NoteNearbyPlace } from "@/lib/types";
import { KakaoNearbyMap } from "./KakaoNearbyMap";
import { KakaoRoadview } from "./KakaoRoadview";

type Origin = { lat: number; lng: number; label?: string };

const PRECISION_TONE = { building: "text-secondary", road: "text-muted", village: "text-muted" } as const;

/** 고른 곳까지의 지도. 카카오 지도를 먼저 쓰고, 키 · 도메인 문제로 못 불러오면 구글 길찾기 지도로 대신 보여 줍니다. */
function RouteMap({
  origin,
  places,
  selected,
  onSelect,
}: {
  origin: Origin;
  places: NoteNearbyPlace[];
  selected: NoteNearbyPlace;
  onSelect: (id: string) => void;
}) {
  const kakao = useKakaoMaps();

  if (kakao.status === "ready") {
    return (
      <>
        <KakaoNearbyMap maps={kakao.maps} origin={origin} places={places} selectedId={selected.id} onSelect={onSelect} />
        <div className="border-t border-line">
          <p className="px-4 pt-3 text-xs font-semibold text-muted">{selected.name} 근처 거리 사진 · 카카오 로드뷰</p>
          <KakaoRoadview maps={kakao.maps} lat={selected.lat} lng={selected.lng} name={selected.name} />
        </div>
      </>
    );
  }
  if (kakao.status === "loading") return <div className="h-72 w-full animate-pulse bg-sand lg:h-[26rem]" aria-label="지도 불러오는 중" />;
  return (
    <>
      <iframe
        key={`${selected.id}-${origin.lat}-${origin.lng}`}
        title={`${origin.label ?? "내 위치"}에서 ${selected.name}까지 길`}
        src={directionsEmbedUrl(origin, selected)}
        className="h-72 w-full lg:h-[26rem]"
        loading="lazy"
      />
      <p className="border-t border-line px-4 py-2 text-xs text-muted">카카오 지도를 불러오지 못해 구글 지도로 보여 드려요.</p>
    </>
  );
}

function NearbyResults({ origin }: { origin: Origin }) {
  const state = useApi(`note:nearby:${origin.lat},${origin.lng},${origin.label ?? ""}`, () =>
    postNoteNearby({ lat: origin.lat, lng: origin.lng, limit: 5, label: origin.label }),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 부모가 다시 그려질 때마다 새 객체가 되지 않게 — 지도가 보이는 범위를 괜히 다시 맞추지 않도록
  const point = useMemo(() => ({ lat: origin.lat, lng: origin.lng, label: origin.label }), [origin.lat, origin.lng, origin.label]);

  return (
    <Loadable {...state} empty="가까운 양조장을 찾지 못했어요.">
      {(res) => {
        const selected = res.places.find((p) => p.id === selectedId) ?? res.places[0];
        return (
          <div className="space-y-4">
            {res.outside_jeju && (
              <p className="rounded-card border border-gold/50 bg-sand p-4 text-sm">
                지금 위치가 제주에서 멀어요. 제주에 도착한 뒤 다시 찾거나, 아래 출발점(예: 제주국제공항)을 골라 보세요. 거리는 지금 위치에서 잰 직선거리입니다.
              </p>
            )}
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <ol className="order-2 space-y-3 lg:order-1">
                {res.places.map((p, i) => {
                  const active = p.id === selected?.id;
                  const photo = p.photos[0];
                  return (
                    <li key={p.id} className={`rounded-card border bg-surface p-4 transition-colors ${active ? "border-primary shadow-sm" : "border-line"}`}>
                      <div className="flex gap-4">
                        {photo && (
                          <a href={photo.product_url} target="_blank" rel="noopener noreferrer" className="shrink-0" title={`${photo.name} 제품 정보`}>
                            <img
                              src={photo.url}
                              alt={`${p.name}에서 빚는 ${photo.name}`}
                              loading="lazy"
                              className="h-24 w-20 rounded-lg border border-line bg-white object-contain p-1"
                            />
                          </a>
                        )}
                        <div className="min-w-0 flex-1">
                          <button type="button" aria-pressed={active} onClick={() => setSelectedId(p.id)} className="flex w-full items-start justify-between gap-3 text-left">
                            <span className="min-w-0">
                              <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                                <span className="font-serif text-sm text-gold">{i + 1}</span>
                                {p.area}
                                {p.visiting && <span className="rounded-pill bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold text-white">찾아가는 양조장</span>}
                              </span>
                              <span className="mt-0.5 block text-lg font-bold">{p.name}</span>
                            </span>
                            <span className="shrink-0 font-serif text-xl text-primary">{formatDistance(p.distance_km)}</span>
                          </button>
                          <p className="mt-1 text-sm">
                            <span className="text-muted">빚는 술 · </span>
                            {p.drinks.join(", ")}
                          </p>
                          {p.photos.length > 1 && (
                            <div className="mt-2 flex gap-1.5" aria-label="빚는 술 사진">
                              {p.photos.slice(1, 5).map((ph) => (
                                <img key={ph.url} src={ph.url} alt={ph.name} title={ph.name} loading="lazy" className="h-10 w-8 rounded border border-line bg-white object-contain" />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 flex items-start gap-1 text-xs text-muted">
                        <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span className="break-keep">
                          {p.address} · <span className={PRECISION_TONE[p.precision]}>{res.precision_labels[p.precision]}</span>
                          {p.address_note && <span className="block text-primary-dark">※ {p.address_note}</span>}
                        </span>
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <a href={`tel:${p.phone.replace(/[^0-9]/g, "")}`} className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1.5 font-semibold hover:border-primary">
                          <Phone size={12} aria-hidden="true" /> {p.phone}
                        </a>
                        <a
                          href={kakaoDirectionsUrl({ name: origin.label ?? "내 위치", lat: origin.lat, lng: origin.lng }, p)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-pill bg-olive px-3 py-1.5 font-semibold text-white hover:bg-olive-dark"
                        >
                          <Navigation size={12} aria-hidden="true" /> 카카오맵 길찾기
                        </a>
                        <a href={p.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-1 py-1.5 text-muted underline-offset-2 hover:underline">
                          출처: {p.source_label} <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {selected && (
                <div className="order-1 lg:sticky lg:top-28 lg:order-2 lg:self-start">
                  <div className="overflow-hidden rounded-card border border-line bg-surface">
                    <RouteMap origin={point} places={res.places} selected={selected} onSelect={setSelectedId} />
                    <p className="border-t border-line px-4 py-2 text-sm">
                      <strong>{origin.label ?? "내 위치"}</strong> → <strong>{selected.name}</strong> · 직선 {formatDistance(selected.distance_km)}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-muted">
              {res.notice} 술 사진: 더술닷컴(농림축산식품부 · 한국농수산식품유통공사) 제품 정보 — 누르면 제품 쪽으로 이동합니다.
            </p>
          </div>
        );
      }}
    </Loadable>
  );
}

export function NearbyFinder() {
  const info = useNoteNearbyInfo();
  const { state: geo, locate } = useGeolocation();
  const [mode, setMode] = useState<"gps" | string | null>(null); // "gps" 또는 고른 출발점 id

  return (
    <Loadable {...info}>
      {(data) => {
        const start = data.start_points.find((s) => s.id === mode);
        const origin: Origin | null =
          mode === "gps" && geo.status === "ok" ? { lat: geo.lat, lng: geo.lng } : start ? { lat: start.lat, lng: start.lng, label: start.label } : null;

        return (
          <div className="space-y-6">
            <section className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-sm md:p-7">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Near Me</p>
                  <h2 className="text-xl font-bold">내 위치에서 가까운 제주 양조장</h2>
                  <p className="text-sm text-muted">제주 양조장 {data.total}곳 가운데 가까운 다섯 곳을 골라 드려요.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode("gps");
                    locate();
                  }}
                  disabled={geo.status === "locating"}
                  className="inline-flex items-center justify-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:opacity-60"
                >
                  <LocateFixed size={16} aria-hidden="true" />
                  {geo.status === "locating" ? "위치 찾는 중…" : "내 위치 찾기 (GPS)"}
                </button>
              </div>

              {mode === "gps" && "message" in geo && <p className="rounded-card bg-sand p-3 text-sm text-primary-dark">{geo.message}</p>}
              {mode === "gps" && geo.status === "ok" && <p className="text-xs text-secondary">위치를 찾았어요 (오차 약 {geo.accuracy}m).</p>}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">GPS 대신 출발점 고르기</p>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
                  {data.start_points.map((s) => (
                    <button key={s.id} type="button" aria-pressed={mode === s.id} onClick={() => setMode(s.id)} className={chip(mode === s.id)}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[0.6875rem] text-muted">{data.privacy}</p>
            </section>

            {origin ? (
              <NearbyResults origin={origin} />
            ) : (
              <p className="rounded-card border border-dashed border-line p-8 text-center text-sm text-muted">
                [내 위치 찾기]를 누르거나 출발점을 고르면 가까운 양조장이 여기에 나타나요.
              </p>
            )}
          </div>
        );
      }}
    </Loadable>
  );
}
