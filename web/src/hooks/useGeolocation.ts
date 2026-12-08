"use client";

// 브라우저의 위치(GPS) 묻기. 누르기 전에는 묻지 않고, 버튼을 눌렀을 때만 위치 권한을 요청합니다.
// 거절 · 꺼짐 · 시간 초과도 화면이 알아들을 수 있는 상태로 바꿔 돌려줍니다(화면이 죽지 않게).
import { useCallback, useState } from "react";
import { useT } from "@/hooks/useI18n";
import { roundCoord } from "@/lib/note/pure";

export type GeoState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ok"; lat: number; lng: number; accuracy: number }
  | { status: "denied" | "unavailable" | "timeout" | "unsupported"; message: string };

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: "idle" });
  // 안내 글은 그릴 때 지금 언어의 사전에서 고릅니다(위치를 찾은 뒤 언어를 바꿔도 따라 바뀌게)
  const t = useT();

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({ status: "unsupported", message: "" });
      return;
    }
    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          status: "ok",
          // 약 100m 단위로 줄여서만 다룹니다 — 가까운 양조장을 고르기엔 충분합니다
          lat: roundCoord(pos.coords.latitude),
          lng: roundCoord(pos.coords.longitude),
          accuracy: Math.round(pos.coords.accuracy),
        }),
      (err) => {
        const kind = err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable";
        setState({ status: kind, message: "" });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  const shown: GeoState = "message" in state ? { ...state, message: t.geo[state.status] } : state;
  return { state: shown, locate };
}
