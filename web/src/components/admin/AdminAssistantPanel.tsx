"use client";

// AI 도우미: 묻고 → AI 가 고칠 내용을 제안 → 관리자가 '적용'을 눌러야 저장. 아래에는 고친 기록과 되돌리기.
// 전화번호 · 주소 · 좌표는 관리자가 적은 값만 받습니다(서버가 지어낸 값을 뺌).
import { useEffect, useRef, useState } from "react";
import { chip } from "@/components/ui";
import { useAdminAssistant, type ChatMessage } from "@/hooks/useAdminAssistant";
import { CANNOT, STARTER_GROUPS, editKey, hasBlank, showValue } from "@/lib/admin/assistant";
import { shortDate } from "@/lib/admin/format";
import type { NoteEditProposal } from "@/lib/types";

const primary = "rounded-pill bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60";

export function AdminAssistantPanel({ token, onExpired }: { token: string; onExpired: () => void }) {
  const bot = useAdminAssistant(token, onExpired);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // 예시를 누르면 입력칸에 채우고, [ ] 부분이 있으면 그곳을 골라 바로 고쳐 쓰게 합니다
  const pick = (ask: string) => {
    setText(ask);
    requestAnimationFrame(() => {
      const box = input.current;
      if (!box) return;
      box.focus();
      const start = ask.indexOf("[");
      if (start >= 0) box.setSelectionRange(start, ask.indexOf("]", start) + 1);
    });
  };

  // 새 답이 오면 대화 끝으로 내려 줍니다(답이 화면 밖에 가려지지 않게)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [bot.messages.length, bot.asking]);

  const send = (message: string) => {
    void bot.ask(message);
    setText("");
  };

  function EditCard({ edit }: { edit: NoteEditProposal }) {
    const state = bot.editStates[editKey(edit)];
    return (
      <li className="space-y-2 rounded-card border border-line bg-surface p-3 text-sm">
        <p>
          <span className="font-semibold">{edit.name}</span> <span className="text-xs text-muted">{edit.section}</span> · {edit.field_label}
        </p>
        <p>
          <span className="text-muted line-through">{showValue(edit.current)}</span> → <span className="font-semibold">{showValue(edit.value)}</span>
        </p>
        {edit.source && (
          <p className="text-xs text-muted">
            출처:{" "}
            {edit.source.url ? (
              <a href={edit.source.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">
                {edit.source.label} (열어서 확인)
              </a>
            ) : (
              edit.source.label
            )}
          </p>
        )}
        {state?.kind === "done" ? (
          <p className="text-secondary">적용했어요. 사이트에 바로 보여요(다른 서버는 1분 안에).</p>
        ) : state?.kind === "skipped" ? (
          <p className="text-muted">적용하지 않았어요.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={state?.kind === "saving"} onClick={() => void bot.apply(edit)} className={primary}>
              {state?.kind === "saving" ? "저장하는 중…" : "적용"}
            </button>
            <button type="button" onClick={() => bot.skip(edit)} className={chip(false)}>
              안 함
            </button>
            {state?.kind === "error" && <span className="text-primary-dark">저장하지 못했어요: {state.message}</span>}
          </div>
        )}
      </li>
    );
  }

  function Bubble({ message, last }: { message: ChatMessage; last: boolean }) {
    const mine = message.role === "user";
    return (
      <div className={`space-y-2 ${mine ? "ml-auto max-w-[85%] text-right" : "max-w-[95%]"}`}>
        <p className={`inline-block whitespace-pre-line rounded-card px-4 py-2.5 text-left text-sm ${mine ? "bg-primary text-white" : "bg-sand"}`}>{message.text}</p>
        {message.edits && message.edits.length > 0 && (
          <ul className="space-y-2">
            {message.edits.map((e) => (
              <EditCard key={editKey(e)} edit={e} />
            ))}
          </ul>
        )}
        {message.notices?.map((n) => (
          <p key={n} className="text-xs text-primary-dark">
            ※ {n}
          </p>
        ))}
        {last && message.suggestions && message.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className={chip(false)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold">AI 도우미</h2>
          <p className="text-sm text-muted">
            손볼 곳을 묻거나 &quot;전화번호 없는 곳 번호를 찾아 줘&quot;처럼 부탁하세요. 전화번호는 카카오맵에 공개된 번호를 찾아와 출처와 함께 보여 줘요. AI 는 제안만 하고, <b>적용</b>을 눌러야 저장돼요.
          </p>
        </div>

        <div className="space-y-4 rounded-card border border-line bg-surface p-4">
          {bot.messages.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold">이렇게 물어보세요</p>
              {STARTER_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <p className="text-xs text-muted">{group.title}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.asks.map((ask) => (
                      <button key={ask} type="button" onClick={() => pick(ask)} className={`${chip(false)} max-w-full whitespace-normal text-left`}>
                        {ask}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted">[ ] 부분은 눌러서 바꿔 적어 주세요. {CANNOT}</p>
            </div>
          ) : (
            bot.messages.map((m, i) => <Bubble key={i} message={m} last={i === bot.messages.length - 1} />)
          )}
          {bot.asking && <p className="text-sm text-muted">생각하는 중…</p>}
          <div ref={end} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex gap-2"
        >
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="예: 낭만와인샵 전화번호를 064-123-4567 로 넣어 줘"
            aria-label="AI 도우미에게 묻기"
            className="min-w-0 flex-1 rounded-pill border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button type="submit" disabled={bot.asking || !text.trim() || hasBlank(text)} className={primary}>
            보내기
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">고친 기록</h2>
        {bot.historyError && <p className="rounded-card bg-sand p-3 text-sm text-primary-dark">{bot.historyError}</p>}
        {bot.history === null && !bot.historyError ? (
          <p className="text-sm text-muted">불러오는 중…</p>
        ) : bot.history && bot.history.length === 0 ? (
          <p className="rounded-card bg-sand p-4 text-sm text-muted">아직 고친 곳이 없어요.</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {bot.history?.map((e) => (
              <li key={editKey(e)} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                <span className="font-semibold">{e.name}</span>
                <span className="text-xs text-muted">
                  {e.section} · {e.field_label}
                </span>
                <span>
                  <span className="text-muted">{showValue(e.original)}</span> → <span className="font-semibold">{showValue(e.value)}</span>
                </span>
                {e.updated_at && <span className="text-xs text-muted">{shortDate(e.updated_at)}</span>}
                <button type="button" onClick={() => void bot.revert(e)} className={`${chip(false)} ml-auto`}>
                  되돌리기
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
