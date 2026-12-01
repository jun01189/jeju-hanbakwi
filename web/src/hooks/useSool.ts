"use client";

// 제주 전통주 화면이 서버에서 받아 오는 값들. 화면은 fetch 대신 이 훅만 씁니다.
import { useApi } from "./useApi";
import { getSoolBreweries, getSoolEvents, getSoolGuide, getSoolQuestions, getSoolShops } from "@/lib/api";

export const useSoolGuide = () => useApi("sool:guide", getSoolGuide);
export const useSoolEvents = () => useApi("sool:events", getSoolEvents);
export const useSoolQuestions = () => useApi("sool:questions", getSoolQuestions);

export function useSoolPlaces(kind: "shops" | "breweries") {
  return useApi(`sool:${kind}`, kind === "shops" ? getSoolShops : getSoolBreweries);
}
