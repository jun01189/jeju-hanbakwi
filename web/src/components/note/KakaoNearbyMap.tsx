"use client";

// 카카오 지도: 출발점(나) + 번호 표시(판매처 · 양조장). 번호를 누르면 그곳을 고릅니다.
// 고른 곳까지 점선을 긋습니다(판매처 찾기 · 양조장 여행 함께 씀). 양조장 여행은 가볼 만한 명소(★)도 함께 찍습니다.
// 지도 SDK 준비는 useKakaoMaps 가, 계산(거리 · 순서)은 서버가 합니다. 이 파일은 그리기만 합니다.
import { useEffect, useRef } from "react";
import { useT } from "@/hooks/useI18n";
import type { KakaoMapInstance, KakaoMaps, KakaoOverlay } from "@/lib/kakaoMap";

type Point = { lat: number; lng: number };
type Place = Point & { id: string; name: string };

type Props = {
  maps: KakaoMaps;
  /** 출발점. 없으면(양조장 여행을 지역으로 찾을 때) 출발 표시와 점선을 그리지 않습니다 */
  origin: (Point & { label?: string }) | null;
  places: Place[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  /** 함께 보여 줄 명소(고를 수는 없음). 없으면 양조장만 */
  spots?: Place[];
  /** 지도 상자 크기. 판매처처럼 좁은 칸에서는 낮게 */
  className?: string;
};

/** 지도 위 표시(말풍선 모양 단추). 카카오 기본 핀 대신 사이트 색과 번호를 쓰려고 직접 만듭니다. */
function pin(text: string, className: string, onClick?: () => void): HTMLElement {
  const el = document.createElement(onClick ? "button" : "div");
  el.className = className;
  el.textContent = text;
  if (onClick) {
    (el as HTMLButtonElement).type = "button";
    el.addEventListener("click", onClick);
  }
  return el;
}

const NO_SPOTS: Place[] = [];

export function KakaoNearbyMap({ maps, origin, places, selectedId, onSelect, spots = NO_SPOTS, className = "h-72 w-full lg:h-[26rem]" }: Props) {
  const t = useT();
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);

  // 지도는 한 번만 만들고, 출발점 · 목록이 바뀌면 보이는 범위만 다시 맞춥니다
  useEffect(() => {
    if (!boxRef.current) return;
    if (!mapRef.current) {
      const center = origin ?? places[0];
      mapRef.current = new maps.Map(boxRef.current, { center: new maps.LatLng(center.lat, center.lng), level: 9 });
    }
    const bounds = new maps.LatLngBounds();
    [...(origin ? [origin] : []), ...places, ...spots].forEach((p) => bounds.extend(new maps.LatLng(p.lat, p.lng)));
    mapRef.current.setBounds(bounds, 48, 48, 48, 48);
  }, [maps, origin, places, spots]);

  // 표시는 고를 때마다 다시 그립니다(고른 곳만 크게 + 점선)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const drawn: KakaoOverlay[] = [];
    const add = (o: KakaoOverlay) => drawn.push(o);

    const selected = places.find((p) => p.id === selectedId);
    if (selected && origin) {
      add(
        new maps.Polyline({
          map,
          path: [new maps.LatLng(origin.lat, origin.lng), new maps.LatLng(selected.lat, selected.lng)],
          strokeWeight: 3,
          strokeColor: "#7b1e2c",
          strokeOpacity: 0.7,
          strokeStyle: "shortdash",
        }),
      );
    }
    if (origin) {
      add(
        new maps.CustomOverlay({
          map,
          position: new maps.LatLng(origin.lat, origin.lng),
          content: pin(origin.label ?? t.seller.me, "rounded-pill border-2 border-white bg-olive px-2.5 py-1 text-xs font-bold text-white shadow-md"),
          zIndex: 3,
        }),
      );
    }
    places.forEach((p, i) => {
      const active = p.id === selectedId;
      add(
        new maps.CustomOverlay({
          map,
          position: new maps.LatLng(p.lat, p.lng),
          content: pin(
            active ? `${i + 1} ${p.name}` : String(i + 1),
            `cursor-pointer rounded-pill border-2 border-white font-bold text-white shadow-md ${active ? "bg-primary px-3 py-1 text-sm" : "bg-cellar/80 px-2 py-0.5 text-xs hover:bg-primary"}`,
            () => onSelect(p.id),
          ),
          zIndex: active ? 4 : 2,
        }),
      );
    });
    spots.forEach((s) =>
      add(
        new maps.CustomOverlay({
          map,
          position: new maps.LatLng(s.lat, s.lng),
          content: pin(`★ ${s.name}`, "rounded-pill border border-white bg-gold px-2 py-0.5 text-[0.7rem] font-semibold text-white shadow-md"),
          zIndex: 1,
        }),
      ),
    );
    return () => drawn.forEach((o) => o.setMap(null));
  }, [maps, origin, places, selectedId, onSelect, spots, t]);

  return <div ref={boxRef} className={className} role="application" aria-label={t.seller.mapAria} />;
}
