"use client";

// 관리자 구역들이 함께 쓰는 작은 부품: 찾기 칸, 알림 띠.
import { useState } from "react";

/** 글자를 칠 때마다 서버를 부르지 않도록, Enter 나 '찾기'를 눌렀을 때만 찾습니다. 지우기(✕)를 누르면 전체로 */
export function AdminSearch({ placeholder, onSearch }: { placeholder: string; onSearch: (query: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(text.trim());
      }}
      className="flex gap-2"
    >
      <input
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value === "") onSearch(""); // 검색 칸의 ✕ 로 지우면 바로 전체로
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={50}
        className="min-w-0 flex-1 rounded-pill border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
      />
      <button type="submit" className="shrink-0 rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-primary">
        찾기
      </button>
    </form>
  );
}

/** 저장 · 숨기기 · 정지 뒤에 무엇이 바뀌었는지 알려 주는 띠 */
export function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div role="status" className="flex items-center justify-between gap-3 rounded-card border border-secondary/40 bg-surface px-4 py-3 text-sm">
      <span>{text}</span>
      <button type="button" onClick={onClose} aria-label="알림 닫기" className="text-muted hover:text-ink">
        ✕
      </button>
    </div>
  );
}
