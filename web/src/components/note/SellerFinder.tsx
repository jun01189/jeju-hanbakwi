"use client";

// 술 사기 — '취향으로 찾기' 결과 술을 내 위치(GPS) 근처에서 살 수 있는 곳. 양조장 체험은 '양조장 여행'이 따로 맡습니다.
// 서버(POST /note/shops/nearby)가 판매처 30곳 가운데 "차로 가까움 + 확실히 살 수 있는 곳"을 골라 줍니다.
// 위치는 버튼을 눌렀을 때만 묻고, 약 100m 단위로 줄여 본문으로 보냅니다(저장하지 않음).
import { useMemo, useState } from "react";
import {
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Store,
} from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { useNoteNearbyInfo } from "@/hooks/useNote";
import { postNoteNearby } from "@/lib/api";
import {
  directionsEmbedUrl,
  formatDistance,
  formatMinutes,
  kakaoDirectionsUrl,
} from "@/lib/note/pure";
import type { NoteSeller, NoteSellerKind } from "@/lib/types";
import { KakaoNearbyMap } from "./KakaoNearbyMap";

type Origin = { lat: number; lng: number; label?: string };

const KIND_TONE: Record<NoteSellerKind, string> = {
  brewery: "bg-primary text-white",
  sool: "bg-secondary text-white",
  bottle: "border border-line text-muted",
};

/** 판매처 지도. 카카오 지도를 먼저 쓰고, 키 · 도메인 문제로 못 불러오면 구글 길찾기 지도로 대신 보여 줍니다. */
function SellerMap({
  origin,
  sellers,
  selected,
  onSelect,
}: {
  origin: Origin;
  sellers: NoteSeller[];
  selected: NoteSeller;
  onSelect: (id: string) => void;
}) {
  const kakao = useKakaoMaps();
  if (kakao.status === "ready") {
    return (
      <KakaoNearbyMap
        maps={kakao.maps}
        origin={origin}
        places={sellers}
        selectedId={selected.id}
        onSelect={onSelect}
        className="h-72 w-full"
      />
    );
  }
  if (kakao.status === "loading")
    return (
      <div
        className="h-72 w-full animate-pulse bg-sand"
        aria-label="지도 불러오는 중"
      />
    );
  return (
    <>
      <iframe
        key={`${selected.id}-${origin.lat}-${origin.lng}`}
        title={`${origin.label ?? "내 위치"}에서 ${selected.name}까지 길`}
        src={directionsEmbedUrl(origin, selected)}
        className="h-72 w-full"
        loading="lazy"
      />
      <p className="border-t border-line px-4 py-2 text-xs text-muted">
        카카오 지도를 불러오지 못해 구글 지도로 보여 드려요.
      </p>
    </>
  );
}

function SellerCard({
  seller,
  index,
  active,
  origin,
  kindLabel,
  onSelect,
}: {
  seller: NoteSeller;
  index: number;
  active: boolean;
  origin: Origin;
  kindLabel: string;
  onSelect: () => void;
}) {
  return (
    <li
      className={`rounded-card border bg-surface p-4 transition-colors ${active ? "border-primary shadow-sm" : "border-line"}`}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-serif text-sm text-gold">{index + 1}</span>
            <span
              className={`rounded-pill px-2 py-0.5 text-[0.625rem] font-semibold ${KIND_TONE[seller.kind]}`}
            >
              {kindLabel}
            </span>
            {seller.area}
          </span>
          <span className="mt-0.5 block text-lg font-bold">{seller.name}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-serif text-xl text-primary">
            차로 약 {formatMinutes(seller.travel_min)}
          </span>
          <span className="text-xs text-muted">
            {formatDistance(seller.distance_km)}
          </span>
        </span>
      </button>
      <p className="mt-1 break-keep text-sm">{seller.note}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {seller.reasons.map((r) => (
          <li
            key={r}
            className={
              seller.matched.length
                ? "font-semibold text-primary"
                : "text-muted"
            }
          >
            · {r}
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-start gap-1 text-xs text-muted">
        <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span className="break-keep">{seller.address}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {seller.phone && (
          <a
            href={`tel:${seller.phone.replace(/[^0-9]/g, "")}`}
            className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1.5 font-semibold hover:border-primary"
          >
            <Phone size={12} aria-hidden="true" /> {seller.phone}
          </a>
        )}
        <a
          href={kakaoDirectionsUrl(
            {
              name: origin.label ?? "내 위치",
              lat: origin.lat,
              lng: origin.lng,
            },
            seller,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-pill bg-olive px-3 py-1.5 font-semibold text-white hover:bg-olive-dark"
        >
          <Navigation size={12} aria-hidden="true" /> 카카오맵 길찾기
        </a>
        {seller.source.url && (
          <a
            href={seller.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-1 py-1.5 text-muted underline-offset-2 hover:underline"
          >
            출처: {seller.source.label}{" "}
            <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

function SellerResults({
  origin,
  drinks,
}: {
  origin: Origin;
  drinks: string[];
}) {
  const state = useApi(
    `note:sellers:${origin.lat},${origin.lng},${origin.label ?? ""},${drinks.join("|")}`,
    () =>
      postNoteNearby({
        lat: origin.lat,
        lng: origin.lng,
        limit: 5,
        label: origin.label,
        drinks,
      }),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 부모가 다시 그려질 때마다 새 객체가 되지 않게 — 지도가 보이는 범위를 괜히 다시 맞추지 않도록
  const point = useMemo(
    () => ({ lat: origin.lat, lng: origin.lng, label: origin.label }),
    [origin.lat, origin.lng, origin.label],
  );

  return (
    <Loadable {...state} empty="가까운 판매처를 찾지 못했어요.">
      {(res) => {
        const selected =
          res.sellers.find((s) => s.id === selectedId) ?? res.sellers[0];
        return (
          <div className="space-y-4">
            {res.outside_jeju && (
              <p className="rounded-card border border-gold/50 bg-sand p-4 text-sm">
                지금 위치가 제주에서 멀어요. 제주에 도착한 뒤 다시 찾거나,
                출발점(예: 제주국제공항)을 골라 보세요.
              </p>
            )}
            <div className="grid gap-4">
              <ol className="order-2 space-y-3">
                {res.sellers.map((s, i) => (
                  <SellerCard
                    key={s.id}
                    seller={s}
                    index={i}
                    active={s.id === selected?.id}
                    origin={origin}
                    kindLabel={res.kind_labels[s.kind]}
                    onSelect={() => setSelectedId(s.id)}
                  />
                ))}
              </ol>
              {selected && (
                <div className="order-1">
                  <div className="overflow-hidden rounded-card border border-line bg-surface">
                    <SellerMap
                      origin={point}
                      sellers={res.sellers}
                      selected={selected}
                      onSelect={setSelectedId}
                    />
                    <p className="border-t border-line px-4 py-2 text-sm">
                      <strong>{origin.label ?? "내 위치"}</strong> →{" "}
                      <strong>{selected.name}</strong> · 차로 약{" "}
                      {formatMinutes(selected.travel_min)}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-muted">
              {res.notice} {res.source_note}
            </p>
          </div>
        );
      }}
    </Loadable>
  );
}

export function SellerFinder({
  drinks,
  topName,
}: {
  drinks: string[];
  topName: string;
}) {
  const info = useNoteNearbyInfo();
  const { state: geo, locate } = useGeolocation();
  const [mode, setMode] = useState<"gps" | string | null>(null); // "gps" 또는 고른 출발점 id

  return (
    <Loadable {...info}>
      {(data) => {
        const start = data.start_points.find((s) => s.id === mode);
        const origin: Origin | null =
          mode === "gps" && geo.status === "ok"
            ? { lat: geo.lat, lng: geo.lng }
            : start
              ? { lat: start.lat, lng: start.lng, label: start.label }
              : null;

        return (
          <section
            className="space-y-6 xl:flex xl:flex-col xl:gap-6 xl:space-y-0"
            aria-label="내 위치 근처에서 살 수 있는 곳"
          >
            <div className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-sm md:p-7 xl:flex xl:flex-1 xl:flex-col xl:gap-5 xl:space-y-0">
              <div className="flex flex-col gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
                    Where to Buy
                  </p>
                  <h2 className="flex items-center gap-2 text-xl font-bold">
                    <Store
                      size={20}
                      className="text-primary"
                      aria-hidden="true"
                    />{" "}
                    {topName}, 내 위치 근처에서 살 수 있는 곳
                  </h2>
                  <p className="text-sm text-muted">
                    제주 판매처 {data.total}곳 가운데 가깝고 확실히 살 수 있는
                    다섯 곳을 골라 드려요. 체험은 &lsquo;양조장 여행&rsquo;에서
                    찾아보세요.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMode("gps");
                    locate();
                  }}
                  disabled={geo.status === "locating"}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:opacity-60"
                >
                  <LocateFixed size={16} aria-hidden="true" />
                  {geo.status === "locating"
                    ? "위치 찾는 중…"
                    : "내 위치 근처 판매처 찾기"}
                </button>
              </div>

              {mode === "gps" && "message" in geo && (
                <p className="rounded-card bg-sand p-3 text-sm text-primary-dark">
                  {geo.message}
                </p>
              )}
              {mode === "gps" && geo.status === "ok" && (
                <p className="text-xs text-secondary">
                  위치를 찾았어요 (오차 약 {geo.accuracy}m).
                </p>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">
                  GPS 대신 출발점 고르기
                </p>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
                  {data.start_points.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={mode === s.id}
                      onClick={() => setMode(s.id)}
                      className={chip(mode === s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-card bg-sand p-4 text-sm xl:mt-auto">
                <p className="font-semibold">이렇게 골라 드려요</p>
                <ul className="mt-2 space-y-1.5 text-muted">
                  <li>
                    <span className="font-semibold text-primary">
                      {data.kind_labels.brewery} · {data.kind_labels.sool}
                    </span>{" "}
                    — 제주 술을 확실히 살 수 있어 조금 멀어도 먼저 보여 드려요.
                    취향 술을 빚는 양조장이면 맨 앞에 와요.
                  </li>
                  <li>
                    <span className="font-semibold text-ink">
                      {data.kind_labels.bottle}
                    </span>{" "}
                    — 와인 · 위스키 중심이라 제주 술은 전화로 확인해 주세요.
                  </li>
                  <li>같은 조건이면 차로 가까운 곳부터 보여 드려요.</li>
                </ul>
                <p className="mt-3 text-xs text-muted">{data.notice}</p>
              </div>
              <p className="text-[0.6875rem] text-muted">
                {data.privacy}
              </p>
            </div>

            {origin && <SellerResults origin={origin} drinks={drinks} />}
          </section>
        );
      }}
    </Loadable>
  );
}
