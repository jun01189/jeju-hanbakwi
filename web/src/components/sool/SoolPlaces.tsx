"use client";

// 판매처 · 양조장 — 서버(GET /sool/shops, /sool/breweries)에서 받은 장소를 목록 + 지도로 그립니다.
import { useSoolPlaces } from "@/hooks/useSool";
import { Loadable } from "./Loadable";
import { PlaceMap } from "./PlaceMap";

export function SoolPlaces({ kind, mapTitle }: { kind: "shops" | "breweries"; mapTitle: string }) {
  const state = useSoolPlaces(kind);

  return (
    <Loadable {...state} empty="등록된 장소가 없습니다.">
      {(places) => <PlaceMap places={places} mapTitle={mapTitle} />}
    </Loadable>
  );
}
