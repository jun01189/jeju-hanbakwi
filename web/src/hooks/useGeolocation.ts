"use client";

// 브라우저의 위치(GPS) 묻기. 누르기 전에는 묻지 않고, 버튼을 눌렀을 때만 위치 권한을 요청합니다.
// 거절 · 꺼짐 · 시간 초과도 화면이 알아들을 수 있는 상태로 바꿔 돌려줍니다(화면이 죽지 않게).
import { useCallback, useState } from "react";
import { roundCoord } from "@/lib/note/pure";

export type GeoState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ok"; lat: number; lng: number; accuracy: number }
  | { status: "denied" | "unavailable" | "timeout" | "unsupported"; message: string };

const MESSAGES = {
  denied: "위치 권한이 꺼져 있어요. 브라우저 주소창 옆 자물쇠에서 위치를 허용하거나, 아래 출발점을 골라 주세요.",
  unavailable: "지금 위치를 알 수 없어요. 잠시 뒤 다시 시도하거나 아래 출발점을 골라 주세요.",
  timeout: "위치를 찾는 데 시간이 너무 걸려요. 다시 시도하거나 아래 출발점을 골라 주세요.",
  unsupported: "이 브라우저는 위치 찾기를 지원하지 않아요. 아래 출발점을 골라 주세요.",
} as const;

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: "idle" });

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({ status: "unsupported", message: MESSAGES.unsupported });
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
        setState({ status: kind, message: MESSAGES[kind] });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  return { state, locate };
}
