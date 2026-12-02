"use client";

// 양조장 위치의 거리 사진(카카오 로드뷰). 근처 300m 안의 가장 가까운 로드뷰를 열고,
// 카메라를 양조장 쪽으로 돌려 "그 자리에 서서 양조장을 바라보는" 사진이 되게 합니다. 로드뷰가 없으면 그렇다고 알려 줍니다.
import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { KakaoMaps } from "@/lib/kakaoMap";
import { bearingDeg } from "@/lib/note/pure";

type Props = { maps: KakaoMaps; lat: number; lng: number; name: string; className?: string };

export function KakaoRoadview({ maps, lat, lng, name, className = "h-56 w-full" }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<boolean | null>(null);

  useEffect(() => {
    if (!boxRef.current) return;
    let alive = true;
    const roadview = new maps.Roadview(boxRef.current);
    const target = new maps.LatLng(lat, lng);
    // 로드뷰가 열리면(그 자리 좌표를 알게 되면) 양조장 쪽을 바라보게 돌립니다
    maps.event.addListener(roadview, "init", () => {
      const at = roadview.getPosition();
      roadview.setViewpoint({ pan: bearingDeg({ lat: at.getLat(), lng: at.getLng() }, { lat, lng }), tilt: 0, zoom: 0 });
    });
    new maps.RoadviewClient().getNearestPanoId(target, 300, (panoId) => {
      if (!alive) return;
      setFound(panoId !== null);
      if (panoId !== null) roadview.setPanoId(panoId, target);
    });
    return () => {
      alive = false;
    };
  }, [maps, lat, lng]);

  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      <div ref={boxRef} className={`h-full w-full ${found === false ? "hidden" : ""}`} aria-label={`${name} 거리 사진(카카오 로드뷰)`} />
      {found === false && (
        <p className="flex h-full flex-col items-center justify-center gap-1 p-4 text-center text-sm text-muted">
          <MapPin size={18} aria-hidden="true" />
          {name} 근처에는 카카오 거리 사진(로드뷰)이 없어요.
        </p>
      )}
      {found === null && <p className="absolute inset-0 grid place-items-center text-sm text-muted">거리 사진 불러오는 중…</p>}
    </div>
  );
}
