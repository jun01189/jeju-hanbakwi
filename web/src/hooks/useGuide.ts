"use client";

// 술길 안내 챗봇의 상태. 대화는 지금 열린 탭에만 두고 어디에도 저장하지 않습니다.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { getNoteGuide, postNoteGuide } from "@/lib/api";
import { toGuideHistory } from "@/lib/note/pure";
import type { NoteGuideReply } from "@/lib/types";
import { useApi } from "./useApi";
import { useLang, useT } from "./useI18n";

type NewMessage =
  | { role: "user"; text: string }
  | { role: "bot"; reply: NoteGuideReply }
  | { role: "error"; text: string };
export type GuideMessage = NewMessage & { id: number };

// ── 지금 보던 술: 취향 결과 같은 다른 화면이 알려 주면, 챗봇이 "이 술"을 그 술로 알아듣습니다 ──
let currentDrink: string | null = null;
const listeners = new Set<() => void>();

export function setGuideDrink(name: string | null) {
  if (currentDrink === name) return;
  currentDrink = name;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useGuideDrink = () =>
  useSyncExternalStore(
    subscribe,
    () => currentDrink,
    () => null,
  );

/** 첫 인사 · 예시 질문. 대화창을 열 때만 부르도록 대화창 안에서 씁니다 */
export const useGuideInfo = () => {
  const lang = useLang();
  return useApi(`note:guide:${lang}`, () => getNoteGuide(lang));
};

export function useGuideChat() {
  const t = useT();
  const lang = useLang();
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [sending, setSending] = useState(false);
  const nextId = useRef(0);
  // send 안에서 지금까지의 대화를 읽으려고 함께 들고 있습니다(앞 대화를 AI 에게 보내 "거기"를 알아듣게)
  const latest = useRef<GuideMessage[]>([]);
  useEffect(() => {
    latest.current = messages;
  }, [messages]);

  const send = useCallback(
    async (
      text: string,
      extra: { drink?: string | null; lat?: number; lng?: number },
    ) => {
      const message = text.trim().slice(0, 200); // 서버 한도와 같게
      if (!message) return;
      const history = toGuideHistory(latest.current);
      const add = (item: NewMessage) =>
        setMessages((list) => [...list, { ...item, id: nextId.current++ }]);
      add({ role: "user", text: message });
      setSending(true);
      try {
        const reply = await postNoteGuide({
          message,
          drink: extra.drink ?? undefined,
          lat: extra.lat,
          lng: extra.lng,
          history,
        }, lang);
        add({ role: "bot", reply });
      } catch (error) {
        add({
          role: "error",
          text: error instanceof Error ? error.message : t.guide.noAnswer,
        });
      } finally {
        setSending(false);
      }
    },
    [t, lang],
  );

  return { messages, sending, send };
}
