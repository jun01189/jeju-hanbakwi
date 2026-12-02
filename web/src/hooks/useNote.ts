"use client";

// 「제주 술 이야기 노트」 화면이 서버와 브라우저 저장소에서 받아 오는 값들.
import { useSyncExternalStore } from "react";
import { useApi } from "./useApi";
import {
  getNoteBrewery,
  getNoteHome,
  getNoteProduct,
  getNoteProducts,
  getNoteNearbyInfo,
  getNoteShops,
  getNoteTaste,
  getNoteTrip,
} from "@/lib/api";
import {
  getAdult,
  getAdultOnServer,
  getSavedCoursesRaw,
  getSavedCoursesRawOnServer,
  parseSavedCourses,
  subscribe,
} from "@/lib/note/storage";

export const useNoteHome = () => useApi("note:home", getNoteHome);
export const useNoteProducts = () => useApi("note:products", getNoteProducts);
export const useNoteProduct = (id: string) => useApi(`note:product:${id}`, () => getNoteProduct(id));
export const useNoteTaste = () => useApi("note:taste", getNoteTaste);
export const useNoteShops = () => useApi("note:shops", getNoteShops);
export const useNoteNearbyInfo = () => useApi("note:nearby-info", getNoteNearbyInfo);
export const useNoteBrewery = () => useApi("note:brewery", getNoteBrewery);
export const useNoteTrip = () => useApi("note:trip", getNoteTrip);

/** 성인 확인 답 ("yes" | "no" | null). 서버에서 그릴 때는 "pending" */
export const useAdult = () => useSyncExternalStore(subscribe, getAdult, getAdultOnServer);

export function useSavedCourses() {
  return parseSavedCourses(useSyncExternalStore(subscribe, getSavedCoursesRaw, getSavedCoursesRawOnServer));
}
