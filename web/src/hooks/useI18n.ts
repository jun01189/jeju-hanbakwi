"use client";

// 지금 언어와 그 언어의 사전. 화면에서는 const t = useT(); 로 받아 {t.nav.taste} 처럼 씁니다.
import { useSyncExternalStore } from "react";
import { dictOf, type Dict, type Lang } from "@/i18n";
import { getLang, getLangOnServer, subscribeLang } from "@/i18n/store";

export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getLangOnServer);
}

export function useT(): Dict {
  return dictOf(useLang());
}
