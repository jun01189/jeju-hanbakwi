"use client";

// 사용자 관리: 이메일로 찾기 · 가입일 · 찜/일정 수 · 이용 정지(한 번 더 묻고, 언제든 풀 수 있음).
// 지우기는 일부러 없습니다. 자기 자신은 서버가 정지를 막습니다(400 → 문장으로 보여 줌).
import { useState } from "react";
import { chip } from "@/components/ui";
import { useAdminUsers } from "@/hooks/useAdminManage";
import { shortDate } from "@/lib/admin/format";
import type { AdminUser } from "@/lib/types";
import { AdminSearch, Notice } from "./AdminParts";

export function AdminUsersPanel({ token, onExpired }: { token: string; onExpired: () => void }) {
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState<string | null>(null); // 정지를 한 번 더 묻는 중인 사용자
  const [notice, setNotice] = useState<string | null>(null);
  const users = useAdminUsers(token, query, onExpired);

  const change = async (user: AdminUser, suspended: boolean) => {
    setAsking(null);
    const result = await users.setSuspended(user.id, suspended);
    const who = user.email ?? "이메일 없는 사용자";
    setNotice(!result.ok ? `바꾸지 못했어요: ${result.message}` : suspended ? `${who} 의 이용을 멈췄어요. '정지 풀기'로 되돌릴 수 있어요.` : `${who} 의 정지를 풀었어요.`);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold">사용자</h2>
        <p className="text-sm text-muted">구글로 로그인한 회원입니다. 정지하면 로그인이 필요한 기능(찜 · 일정 · AI)을 쓸 수 없어요.</p>
      </div>
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      <AdminSearch placeholder="이메일 일부로 찾기" onSearch={setQuery} />

      {users.loading ? (
        <p className="text-sm text-muted">불러오는 중…</p>
      ) : users.error ? (
        <div className="space-y-2 rounded-card bg-sand p-4 text-sm">
          <p>사용자를 불러오지 못했어요: {users.error}</p>
          <button type="button" onClick={users.retry} className={chip(false)}>
            다시 시도
          </button>
        </div>
      ) : users.items.length === 0 ? (
        <p className="rounded-card bg-sand p-4 text-sm">{query ? "찾는 이메일이 없어요." : "아직 가입한 사용자가 없어요."}</p>
      ) : (
        <ul className="divide-y divide-line rounded-card border border-line bg-surface">
          {users.items.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{user.email ?? "(이메일 없음)"}</p>
                <p className="text-xs text-muted">
                  가입 {shortDate(user.created_at)} · 찜 {user.favorite_count} · 일정 {user.trip_count}
                </p>
              </div>
              {user.suspended && <span className="rounded-pill bg-primary/10 px-2.5 py-0.5 text-xs text-primary-dark">정지됨</span>}
              {user.suspended ? (
                <button type="button" onClick={() => void change(user, false)} className={chip(false)}>
                  정지 풀기
                </button>
              ) : asking === user.id ? (
                <span className="flex items-center gap-2">
                  <span className="text-xs text-primary-dark">정말 멈출까요?</span>
                  <button type="button" onClick={() => void change(user, true)} className="rounded-pill bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
                    이용 정지
                  </button>
                  <button type="button" onClick={() => setAsking(null)} className={chip(false)}>
                    아니요
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setAsking(user.id)} className={chip(false)}>
                  이용 정지
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {users.hasMore && !users.loading && (
        <button type="button" onClick={() => void users.loadMore()} disabled={users.loadingMore} className={chip(false)}>
          {users.loadingMore ? "불러오는 중…" : "더 보기"}
        </button>
      )}
    </div>
  );
}
