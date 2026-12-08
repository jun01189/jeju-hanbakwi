"use client";

// 「제주 술 이야기 노트」 화면이 서버와 브라우저 저장소에서 받아 오는 값들.
// 서버 자료는 고른 언어로 받습니다. 열쇠(key)에 언어를 넣어, 언어를 바꾸면 다시 불러옵니다.
import { useSyncExternalStore } from "react";
import { useApi } from "./useApi";
import { useLang } from "./useI18n";
import {
  getNoteBrewery,
  getNoteBreweryTrip,
  getNoteFestivals,
  getNoteHome,
  getNoteProduct,
  getNoteProducts,
  getNoteNearbyInfo,
  getNoteShops,
  getNoteTaste,
} from "@/lib/api";
import { getAdult, getAdultOnServer, subscribe } from "@/lib/note/storage";

export const useNoteHome = () => {
  const lang = useLang();
  return useApi(`note:home:${lang}`, () => getNoteHome(lang));
};
export const useNoteFestivals = () => {
  const lang = useLang();
  return useApi(`note:festivals:${lang}`, () => getNoteFestivals(lang));
};
export const useNoteProducts = () => {
  const lang = useLang();
  return useApi(`note:products:${lang}`, () => getNoteProducts(lang));
};
export const useNoteProduct = (id: string) => {
  const lang = useLang();
  return useApi(`note:product:${id}:${lang}`, () => getNoteProduct(id, lang));
};
export const useNoteTaste = () => {
  const lang = useLang();
  return useApi(`note:taste:${lang}`, () => getNoteTaste(lang));
};
export const useNoteShops = () => {
  const lang = useLang();
  return useApi(`note:shops:${lang}`, () => getNoteShops(lang));
};
export const useNoteNearbyInfo = () => {
  const lang = useLang();
  return useApi(`note:nearby-info:${lang}`, () => getNoteNearbyInfo(lang));
};
export const useNoteBrewery = () => {
  const lang = useLang();
  return useApi(`note:brewery:${lang}`, () => getNoteBrewery(lang));
};
export const useNoteBreweryTrip = () => {
  const lang = useLang();
  return useApi(`note:brewery-trip:${lang}`, () => getNoteBreweryTrip(lang));
};

/** 성인 확인 답 ("yes" | "no" | null). 서버에서 그릴 때는 "pending" */
export const useAdult = () => useSyncExternalStore(subscribe, getAdult, getAdultOnServer);


