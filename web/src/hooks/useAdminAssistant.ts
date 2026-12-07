"use client";

// AI 도우미 대화 · 제안 적용 · 고친 기록 · 되돌리기. 화면 부품은 이 훅만 부릅니다.
// AI 는 제안만 하고, 저장은 관리자가 '적용'을 누를 때 saveNoteEdit 로 합니다.
import { useCallback, useEffect, useState } from "react";
import { ApiError, getNoteEdits, postAdminAssistant, revertNoteEdit, saveNoteEdit } from "@/lib/api";
import { editKey, historyFor } from "@/lib/admin/assistant";
import type { AdminChatTurn, NoteEdit, NoteEditProposal } from "@/lib/types";

export type ChatMessage = AdminChatTurn & { edits?: NoteEditProposal[]; notices?: string[]; suggestions?: string[] };
type EditState = { kind: "saving" } | { kind: "done" } | { kind: "skipped" } | { kind: "error"; message: string };

const errorText = (e: unknown) => (e instanceof Error ? e.message : "알 수 없는 오류");

export function useAdminAssistant(token: string, onExpired: () => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [asking, setAsking] = useState(false);
  const [editStates, setEditStates] = useState<Record<string, EditState>>({});
  const [history, setHistory] = useState<NoteEdit[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const watch = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      return errorText(e);
    },
    [onExpired],
  );

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await getNoteEdits(token));
      setHistoryError(null);
    } catch (e) {
      setHistoryError(watch(e));
    }
  }, [token, watch]);

  useEffect(() => {
    const start = async () => {
      await Promise.resolve();
      await loadHistory();
    };
    void start();
  }, [loadHistory]);

  const ask = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || asking) return;
      const before = messages;
      setMessages([...before, { role: "user", text: message }]);
      setAsking(true);
      try {
        const reply = await postAdminAssistant(token, { message, history: historyFor(before) });
        setMessages((now) => [...now, { role: "bot", text: reply.reply, edits: reply.edits, notices: reply.notices, suggestions: reply.suggestions }]);
      } catch (e) {
        setMessages((now) => [...now, { role: "bot", text: `답을 받지 못했어요: ${watch(e)}` }]);
      } finally {
        setAsking(false);
      }
    },
    [asking, messages, token, watch],
  );

  /** 제안 하나를 저장합니다. 저장되면 사이트(판매처 찾기 · 술길 안내 …)에 바로 보입니다 */
  const apply = useCallback(
    async (edit: NoteEditProposal) => {
      const key = editKey(edit);
      setEditStates((s) => ({ ...s, [key]: { kind: "saving" } }));
      try {
        await saveNoteEdit(token, { section: edit.section, id: edit.id, field: edit.field, value: edit.value });
        setEditStates((s) => ({ ...s, [key]: { kind: "done" } }));
        await loadHistory();
      } catch (e) {
        setEditStates((s) => ({ ...s, [key]: { kind: "error", message: watch(e) } }));
      }
    },
    [token, watch, loadHistory],
  );

  const skip = useCallback((edit: NoteEditProposal) => setEditStates((s) => ({ ...s, [editKey(edit)]: { kind: "skipped" } })), []);

  /** 되돌리기: 고친 값을 지워 원래 값(note.json)으로 */
  const revert = useCallback(
    async (edit: NoteEdit) => {
      try {
        await revertNoteEdit(token, { section: edit.section, id: edit.id, field: edit.field });
        setEditStates((s) => {
          const next = { ...s };
          delete next[editKey(edit)];
          return next;
        });
        await loadHistory();
      } catch (e) {
        setHistoryError(`되돌리지 못했어요: ${watch(e)}`);
      }
    },
    [token, watch, loadHistory],
  );

  return { messages, asking, ask, editStates, apply, skip, history, historyError, revert };
}
