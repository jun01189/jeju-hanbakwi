"use client";

// 술 사기 — '취향으로 찾기' 결과 술을 내 위치(GPS) 근처에서 살 수 있는 곳. 양조장 체험은 '양조장 여행'이 따로 맡습니다.
// 서버(POST /note/shops/nearby)가 제주 술을 확실히 파는 전통주 가게 · 양조장 직판 가운데 가까운 세 곳을 골라 줍니다.
// 위치는 버튼을 눌렀을 때만 묻고, 약 100m 단위로 줄여 본문으로 보냅니다(저장하지 않음).
import { useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  LocateFixed,
  Navigation,
  Phone,
  Store,
} from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { chip } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang, useT } from "@/hooks/useI18n";
import { useGeolocation } from "@/hooks/useGeolocation";
import { setGuideDrink } from "@/hooks/useGuide";
import { useKakaoMaps } from "@/hooks/useKakaoMaps";
import { useNoteNearbyInfo } from "@/hooks/useNote";
import { postNoteNearby } from "@/lib/api";
import {
  directionsEmbedUrl,
  formatDistance,
  kakaoDirectionsUrl,
} from "@/lib/note/pure";
import type { NoteSeller, NoteSellerKind } from "@/lib/types";
import type { Dict } from "@/i18n";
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
  const t = useT();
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
        aria-label={t.seller.mapLoading}
      />
    );
  return (
    <>
      <iframe
        key={`${selected.id}-${origin.lat}-${origin.lng}`}
        title={t.seller.routeTitle(origin.label ?? t.seller.myLocation, selected.name)}
        src={directionsEmbedUrl(origin, selected)}
        className="h-72 w-full"
        loading="lazy"
      />
      <p className="border-t border-line px-4 py-2 text-xs text-muted">
        {t.seller.googleFallback}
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
  const t = useT();
  // 카드는 짧게: 이름 · 종류 · 차로 시간 · 한 줄 이유 · 전화/길찾기. 주소는 길찾기에서 보면 돼 뺍니다.
  return (
    <li
      className={`rounded-card border bg-surface px-4 py-3 transition-colors ${active ? "border-primary shadow-sm" : "border-line"}`}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="font-serif text-sm text-gold">{index + 1}</span>
          <span className="truncate font-bold">{seller.name}</span>
          <span
            className={`shrink-0 rounded-pill px-2 py-0.5 text-[0.625rem] font-semibold ${KIND_TONE[seller.kind]}`}
          >
            {kindLabel}
          </span>
        </span>
        <span className="shrink-0 font-serif text-primary">
          {t.seller.driveAbout(minutesText(seller.travel_min, t))}
        </span>
      </button>
      <p
        className={`mt-1 truncate text-sm ${seller.matched.length ? "font-semibold text-primary" : "text-muted"}`}
      >
        {seller.reasons[0]} · {seller.area} ·{" "}
        {formatDistance(seller.distance_km)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {seller.phone && (
          <a
            href={`tel:${seller.phone.replace(/[^0-9]/g, "")}`}
            aria-label={t.seller.callAria(seller.name, seller.phone)}
            className="inline-flex items-center gap-1 rounded-pill border border-line px-3 py-1 font-semibold hover:border-primary"
          >
            <Phone size={12} aria-hidden="true" /> {t.seller.call}
          </a>
        )}
        <a
          href={kakaoDirectionsUrl(
            {
              name: origin.label ?? t.seller.myLocation,
              lat: origin.lat,
              lng: origin.lng,
            },
            seller,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-pill bg-olive px-3 py-1 font-semibold text-white hover:bg-olive-dark"
        >
          <Navigation size={12} aria-hidden="true" /> {t.seller.directions}
        </a>
        {seller.source.url && (
          <a
            href={seller.source.url}
            target="_blank"
            rel="noopener noreferrer"
            title={seller.source.label}
            className="inline-flex items-center gap-1 px-1 py-1 text-muted underline-offset-2 hover:underline"
          >
            {t.seller.source} <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

/** 이동 시간(분) → 글 (pure.ts 의 formatMinutes 는 한국어 고정이라 사전으로 만듭니다) */
function minutesText(min: number, t: Dict): string {
  return t.seller.duration(Math.floor(min / 60), min % 60);
}

function SellerResults({
  origin,
  drinks,
}: {
  origin: Origin;
  drinks: string[];
}) {
  const t = useT();
  const lang = useLang();
  const state = useApi(
    `note:sellers:${lang}:${origin.lat},${origin.lng},${origin.label ?? ""},${drinks.join("|")}`,
    () =>
      postNoteNearby({
        lat: origin.lat,
        lng: origin.lng,
        limit: 3,
        label: origin.label,
        drinks,
      }, lang),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 부모가 다시 그려질 때마다 새 객체가 되지 않게 — 지도가 보이는 범위를 괜히 다시 맞추지 않도록
  const point = useMemo(
    () => ({ lat: origin.lat, lng: origin.lng, label: origin.label }),
    [origin.lat, origin.lng, origin.label],
  );

  return (
    <Loadable {...state} empty={t.seller.noResults}>
      {(res) => {
        const selected =
          res.sellers.find((s) => s.id === selectedId) ?? res.sellers[0];
        return (
          <div className="space-y-4">
            {res.outside_jeju && (
              <p className="rounded-card border border-gold/50 bg-sand p-4 text-sm">
                {t.seller.outsideJeju}
              </p>
            )}
            <div className="grid gap-4">
              <ol className="order-2 space-y-2">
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
                      <strong>{origin.label ?? t.seller.myLocation}</strong> →{" "}
                      <strong>{selected.name}</strong> ·{" "}
                      {t.seller.driveAbout(minutesText(selected.travel_min, t))}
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
  const t = useT();
  const info = useNoteNearbyInfo();
  // 취향 결과 술을 챗봇에 알려 줘, "이 술 어디서 사?"를 이 술로 알아듣게 합니다
  useEffect(() => {
    setGuideDrink(topName);
    return () => setGuideDrink(null);
  }, [topName]);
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
            className="space-y-6"
            aria-label={t.seller.sectionAria}
          >
            <div className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-sm md:p-7">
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
                    {t.seller.heading(topName)}
                  </h2>
                  <p className="text-sm text-muted">
                    {t.seller.intro(
                      data.kind_labels.sool,
                      data.kind_labels.brewery,
                      data.total,
                    )}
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
                    ? t.seller.locating
                    : t.seller.findNearby}
                </button>
              </div>

              {mode === "gps" && "message" in geo && (
                <p className="rounded-card bg-sand p-3 text-sm text-primary-dark">
                  {geo.message}
                </p>
              )}
              {mode === "gps" && geo.status === "ok" && (
                <p className="text-xs text-secondary">
                  {t.seller.located(geo.accuracy)}
                </p>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted">
                  {t.seller.pickStart}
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
              <div className="rounded-card bg-sand p-4 text-sm">
                <p className="font-semibold">{t.seller.howTitle}</p>
                <ul className="mt-2 space-y-1.5 text-muted">
                  <li>
                    {t.seller.howOnlyPre}
                    <span className="font-semibold text-primary">
                      {data.kind_labels.sool} · {data.kind_labels.brewery}
                    </span>
                    {t.seller.howOnlyPost}
                  </li>
                  <li>
                    {t.seller.howOrder}
                  </li>
                </ul>
                {/* 어떤 곳 가운데서 고르는지 미리 보여 줍니다 */}
                <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  {data.picks.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-pill border border-line bg-surface px-2.5 py-1"
                    >
                      {p.name}{" "}
                      <span className="text-muted">
                        {p.area.split(" · ")[0]}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted">{data.notice}</p>
              </div>
              <p className="text-[0.6875rem] text-muted">{data.privacy}</p>
            </div>

            {origin && <SellerResults origin={origin} drinks={drinks} />}
          </section>
        );
      }}
    </Loadable>
  );
}
