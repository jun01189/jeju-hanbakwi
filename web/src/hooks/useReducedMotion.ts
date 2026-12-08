"use client";

// 운영체제의 '움직임 줄이기' 설정(prefers-reduced-motion)을 읽습니다. 켜져 있으면 슬라이드가 저절로 넘어가지 않게 합니다.
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// 서버에서 그릴 때는 알 수 없으니 '줄이기'로 두어, 첫 화면에서 저절로 움직이지 않게 합니다
export const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);
