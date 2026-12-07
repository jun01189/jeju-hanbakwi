"use client";

// AI 사용량: 기간(7 · 30 · 90일) · 합계 카드 · 날짜별 막대 · 많이 쓴 사용자.
// 그래프 라이브러리 없이 막대 너비(%)만으로 그립니다. 계산은 lib/admin/format.ts.
import { useState } from "react";
import { chip } from "@/components/ui";
import { useAdminUsage } from "@/hooks/useAdminManage";
import { USAGE_DAYS, aiShare, barPercent, formatNumber } from "@/lib/admin/format";

function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-card bg-sand p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function AdminUsagePanel({ token, onExpired }: { token: string; onExpired: () => void }) {
  const [days, setDays] = useState(30);
  const { data, loading, error } = useAdminUsage(token, days, onExpired);
  const maxTokens = Math.max(0, ...(data?.by_day.map((d) => d.tokens_total) ?? []));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-bold">AI 사용량</h2>
          <p className="text-sm text-muted">술길 안내 · 일정 짜기에서 AI 를 부른 양입니다. 서버 키 토큰이 서비스가 내는 몫이에요.</p>
        </div>
        <div className="flex gap-2">
          {USAGE_DAYS.map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)} className={chip(days === d)}>
              최근 {d}일
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted">불러오는 중…</p>
      ) : error || !data ? (
        <p className="rounded-card bg-sand p-4 text-sm">사용량을 불러오지 못했어요: {error}</p>
      ) : data.total.requests === 0 ? (
        <p className="rounded-card bg-sand p-4 text-sm">최근 {days}일 동안 AI 를 쓴 기록이 없어요.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card label="요청" value={formatNumber(data.total.requests)} sub={`AI ${aiShare(data.total.ai_requests, data.total.requests)}% · 규칙 ${formatNumber(data.total.rule_requests)}`} />
            <Card label="토큰 합계" value={formatNumber(data.total.tokens_total)} sub={`입력 ${formatNumber(data.total.tokens_in)} · 출력 ${formatNumber(data.total.tokens_out)}`} />
            <Card label="서버 키 토큰" value={formatNumber(data.total.server_tokens_total)} sub={`서버 키 요청 ${formatNumber(data.total.server_key_requests)}`} />
            <Card label="오늘" value={`${formatNumber(data.today.requests)}회`} sub={`토큰 ${formatNumber(data.today.tokens_total)}`} />
          </div>
          {data.truncated && <p className="text-xs text-primary-dark">기록이 많아 일부만 더했어요. 기간을 줄이면 정확해요.</p>}

          <section className="space-y-2">
            <h3 className="font-bold">날짜별 (토큰)</h3>
            <ul className="space-y-1.5">
              {data.by_day.map((d) => (
                <li key={d.date} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="text-muted">{d.date}</span>
                  <span className="h-3 overflow-hidden rounded-pill bg-sand">
                    <span className="block h-full rounded-pill bg-primary" style={{ width: `${barPercent(d.tokens_total, maxTokens)}%` }} />
                  </span>
                  <span className="text-xs text-muted">
                    {formatNumber(d.tokens_total)} · {d.requests}회
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {data.by_user && data.by_user.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-bold">많이 쓴 사용자</h3>
              <ul className="divide-y divide-line rounded-card border border-line bg-surface">
                {data.by_user.map((u) => (
                  <li key={u.user_id ?? "guest"} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <span className="truncate">{u.user_id ? (u.email ?? "(이메일 없음)") : "로그인 안 한 요청"}</span>
                    <span className="text-xs text-muted">
                      토큰 {formatNumber(u.tokens_total)} · {u.requests}회
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
