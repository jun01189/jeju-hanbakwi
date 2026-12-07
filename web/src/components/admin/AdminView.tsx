"use client";

// 관리자 화면. 로그인 · 권한 상태에 따라 안내를 바꾸고, 관리자면 구역(상태판 · 여행지 · 사용자 · AI 사용량)을 보여 줍니다.
// 새 구역은 lib/admin/sections.ts 에 한 줄 + 아래 SECTION_VIEWS 에 부품 하나를 이어 붙이면 됩니다.
import { useState } from "react";
import { useAdmin, type AdminState } from "@/hooks/useAdmin";
import { ADMIN_SECTIONS, type AdminSectionId } from "@/lib/admin/sections";
import type { AdminOverview } from "@/lib/types";
import { chip } from "@/components/ui";
import { AdminAssistantPanel } from "./AdminAssistantPanel";
import { AdminOverviewPanel } from "./AdminOverviewPanel";
import { AdminPlacesPanel } from "./AdminPlacesPanel";
import { AdminUsagePanel } from "./AdminUsagePanel";
import { AdminUsersPanel } from "./AdminUsersPanel";

type SectionProps = { overview: AdminOverview; token: string; onExpired: () => void };
const SECTION_VIEWS: Partial<Record<AdminSectionId, (props: SectionProps) => React.ReactNode>> = {
  overview: AdminOverviewPanel,
  assistant: AdminAssistantPanel,
  places: AdminPlacesPanel,
  users: AdminUsersPanel,
  "ai-usage": AdminUsagePanel,
};

const box = "space-y-3 rounded-card border border-line bg-surface p-6 text-center";
const button = "rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark";

function Gate({ state, login, reload }: { state: AdminState; login: () => void; reload: () => void }) {
  switch (state.kind) {
    case "checking":
    case "loading":
      return <p className="text-sm text-muted">불러오는 중…</p>;
    case "no-config":
      return (
        <div className={box}>
          <p className="font-bold">관리자 로그인이 아직 설정되지 않았어요</p>
          <p className="text-sm text-muted">웹 환경변수 NEXT_PUBLIC_SUPABASE_URL 과 서버의 ADMIN_EMAILS 를 넣으면 열립니다. (docs/admin.md)</p>
        </div>
      );
    case "signed-out":
      return (
        <div className={box}>
          <p className="font-bold">관리자만 들어올 수 있어요</p>
          {state.message && <p className="text-sm text-primary-dark">{state.message}</p>}
          <button type="button" onClick={login} className={button}>
            구글로 로그인
          </button>
        </div>
      );
    case "forbidden":
      return (
        <div className={box}>
          <p className="font-bold">관리자 계정이 아니에요</p>
          <p className="text-sm text-muted">서버에 등록된 관리자 이메일로 로그인해야 합니다.</p>
        </div>
      );
    case "error":
      return (
        <div className={box}>
          <p className="font-bold">상태판을 불러오지 못했어요</p>
          <p className="text-sm text-muted">{state.message}</p>
          <button type="button" onClick={reload} className={button}>
            다시 시도
          </button>
        </div>
      );
    default:
      return null;
  }
}

export function AdminView() {
  const { state, token, login, logout, reload, expire } = useAdmin();
  const [section, setSection] = useState<AdminSectionId>("overview");
  const current = ADMIN_SECTIONS.find((s) => s.id === section) ?? ADMIN_SECTIONS[0];
  const dbReady = state.kind === "ready" && state.overview.system.database === "ok";
  const View = SECTION_VIEWS[current.id];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold md:text-3xl">관리자</h1>
          <p className="text-muted">노트 자료와 서버 상태를 살펴보는 곳입니다.</p>
        </div>
        {state.kind === "ready" && (
          <div className="flex gap-2">
            <button type="button" onClick={reload} className={chip(false)}>
              새로 고침
            </button>
            <button type="button" onClick={logout} className={chip(false)}>
              로그아웃
            </button>
          </div>
        )}
      </section>

      {state.kind !== "ready" ? (
        <Gate state={state} login={login} reload={reload} />
      ) : (
        <>
          <nav aria-label="관리 구역" className="flex gap-2 overflow-x-auto pb-1">
            {ADMIN_SECTIONS.map((s) => (
              <button key={s.id} type="button" onClick={() => setSection(s.id)} className={chip(s.id === section)}>
                {s.label}
                {s.needsDb && !dbReady && <span className="ml-1.5 text-xs opacity-70">준비 중</span>}
              </button>
            ))}
          </nav>
          {View && token && (!current.needsDb || dbReady) ? (
            <View overview={state.overview} token={token} onExpired={expire} />
          ) : (
            <div className={box}>
              <p className="font-bold">{current.label}</p>
              <p className="text-sm text-muted">{current.description}</p>
              <p className="text-sm text-muted">
                {current.needsDb && !dbReady ? "서버가 DB(Supabase)에 연결되면 열 수 있어요." : "화면을 만들고 있어요."}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
