"use client";

// 카카오 지도 SDK 준비 상태. 실패해도 화면이 죽지 않도록 "error" 로 알려 주고, 화면은 대신 다른 지도를 보여 줍니다.
import { useEffect, useState } from "react";
import { loadKakaoMaps, type KakaoMaps } from "@/lib/kakaoMap";

export type KakaoState = { status: "loading" } | { status: "ready"; maps: KakaoMaps } | { status: "error"; message: string };

export function useKakaoMaps(): KakaoState {
  const [state, setState] = useState<KakaoState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    loadKakaoMaps()
      .then((maps) => alive && setState({ status: "ready", maps }))
      .catch((err: Error) => alive && setState({ status: "error", message: err.message }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
