"use client";

// 상태판: 서버 연결 · 자료 수 · 손봐야 할 곳(검색 · 구역 거르기 · 더 보기).
import { useState } from "react";
import { countBySection, filterIssues } from "@/lib/admin/sections";
import type { AdminOverview } from "@/lib/types";
import { chip } from "@/components/ui";

const PAGE = 10;

function Light({ label, ok, value }: { label: string; ok: boolean; value: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 font-bold ${ok ? "text-secondary" : "text-primary"}`}>{value}</p>
    </div>
  );
}

export function AdminOverviewPanel({ overview }: { overview: AdminOverview }) {
  const { system, admins, counts, issues } = overview;
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const found = filterIssues(issues, query, section);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-lg font-bold">서버 연결</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Light label="DB" ok={system.database === "ok"} value={system.database === "ok" ? "연결됨" : "연결 안 됨"} />
          <Light label="로그인" ok={system.login === "on"} value={system.login === "on" ? "켜짐" : "꺼짐"} />
          <Light label="AI" ok={system.ai === "ai"} value={system.ai === "ai" ? "AI 사용" : "규칙만"} />
          <Light label="사진" ok={system.photos > 0} value={`${system.photos}장`} />
          <Light label="관리자" ok={admins > 0} value={`${admins}명`} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">자료 수</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {counts.map((c) => (
            <div key={c.label} className="rounded-card bg-sand p-4">
              <p className="text-xs text-muted">{c.label}</p>
              <p className="mt-1 text-2xl font-extrabold">{c.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-bold">손봐야 할 곳 {issues.length}건</h2>
          <p className="text-xs text-muted">자료 파일: api/data/note.json</p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          placeholder="이름이나 문제로 찾기"
          aria-label="손봐야 할 곳 찾기"
          className="w-full rounded-pill border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setSection(null)} className={chip(section === null)}>
            전체 {issues.length}
          </button>
          {countBySection(issues).map((s) => (
            <button key={s.section} type="button" onClick={() => setSection(s.section)} className={chip(section === s.section)}>
              {s.section} {s.count}
            </button>
          ))}
        </div>

        {issues.length === 0 ? (
          <p className="rounded-card bg-sand p-4 text-sm">손봐야 할 곳이 없어요.</p>
        ) : found.length === 0 ? (
          <p className="rounded-card bg-sand p-4 text-sm text-muted">찾는 조건에 맞는 곳이 없어요.</p>
        ) : (
          // 폰에서도 깨지지 않게 표 대신 줄 목록으로 그립니다
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {found.slice(0, shown).map((i) => (
              <li key={`${i.section}-${i.item_id}-${i.problem}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                <span className="rounded-pill bg-sand px-2.5 py-0.5 text-xs text-muted">{i.section}</span>
                <span className="font-semibold">{i.name}</span>
                <span className="text-primary-dark">{i.problem}</span>
                <span className="ml-auto text-xs text-muted">{i.item_id}</span>
              </li>
            ))}
          </ul>
        )}
        {found.length > shown && (
          <button type="button" onClick={() => setShown(shown + PAGE)} className={chip(false)}>
            더 보기 ({found.length - shown}건 남음)
          </button>
        )}
      </section>
    </div>
  );
}
