"use client";

// 고른 양조장 근처의 거리 사진(카카오 로드뷰). 근처 300m 안에 로드뷰가 없으면 그렇다고 알려 줍니다.
// 좌표가 '마을 기준'인 곳은 실제 건물과 다를 수 있어, 사진 위에 그 점을 함께 적습니다.
import { useEffect, useRef, useState } from "react";
import type { KakaoMaps } from "@/lib/kakaoMap";

export function KakaoRoadview({ maps, lat, lng, name }: { maps: KakaoMaps; lat: number; lng: number; name: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<boolean | null>(null);

  useEffect(() => {
    if (!boxRef.current) return;
    let alive = true;
    const roadview = new maps.Roadview(boxRef.current);
    const position = new maps.LatLng(lat, lng);
    new maps.RoadviewClient().getNearestPanoId(position, 300, (panoId) => {
      if (!alive) return;
      setFound(panoId !== null);
      if (panoId !== null) roadview.setPanoId(panoId, position);
    });
    return () => {
      alive = false;
    };
  }, [maps, lat, lng]);

  return (
    <div className="relative">
      <div ref={boxRef} className={`h-56 w-full ${found === false ? "hidden" : ""}`} aria-label={`${name} 근처 거리 사진`} />
      {found === false && <p className="p-4 text-sm text-muted">{name} 근처에는 카카오 거리 사진(로드뷰)이 없어요.</p>}
      {found === null && <p className="absolute inset-0 grid place-items-center text-sm text-muted">거리 사진 불러오는 중…</p>}
    </div>
  );
}
