"use client";

// 양조장 · 명소: 사이트에 실제로 보이는 양조장 · 판매처 · 명소(api/data/note.json)를 찾고 거르고 손볼 점을 봅니다.
// 고치기는 note.json 을 고쳐 다시 배포합니다(운영 서버는 파일을 바꿀 수 없어서). 그래서 여기에는 보기만 둡니다.
import { useState } from "react";
import { chip } from "@/components/ui";
import { useAdminPlaces } from "@/hooks/useAdminManage";
import { FIELD_LABELS, filterPlaces, kakaoMapUrl } from "@/lib/admin/places";

const PAGE = 15;

export function AdminPlacesPanel({ token, onExpired }: { token: string; onExpired: () => void }) {
  const [round, setRound] = useState(0);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<string | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const { data, loading, error } = useAdminPlaces(token, round, onExpired);
  const reset = () => setShown(PAGE);

  if (loading) return <p className="text-sm text-muted">불러오는 중…</p>;
  if (error || !data)
    return (
      <div className="space-y-2 rounded-card bg-sand p-4 text-sm">
        <p>양조장 · 명소를 불러오지 못했어요: {error}</p>
        <button type="button" onClick={() => setRound(round + 1)} className={chip(false)}>
          다시 시도
        </button>
      </div>
    );

  const found = filterPlaces(data.items, query, section, onlyProblems);
  const problemCount = data.items.filter((p) => p.problems.length > 0).length;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold">양조장 · 명소 {data.items.length}곳</h2>
        <p className="text-sm text-muted">
          사이트(양조장 이야기 · 판매처 찾기 · 양조장 여행)에 보이는 곳 그대로입니다. 전화번호 · 주소 · 좌표 · 소개는 “AI 도우미”에서 고칠 수 있고, 이름 · 술 · 사진은 <code>api/data/note.json</code> 을 고쳐 다시 배포해요.
        </p>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          reset();
        }}
        placeholder="이름 · 지역 · 주소 · 대표 술로 찾기"
        aria-label="양조장 · 명소 찾기"
        className="w-full rounded-pill border border-line bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => (setSection(null), reset())} className={chip(section === null)}>
          전체 {data.items.length}
        </button>
        {data.counts.map((c) => (
          <button key={c.label} type="button" onClick={() => (setSection(c.label), reset())} className={chip(section === c.label)}>
            {c.label} {c.value}
          </button>
        ))}
        <button type="button" onClick={() => (setOnlyProblems(!onlyProblems), reset())} className={chip(onlyProblems)}>
          손볼 곳만 {problemCount}
        </button>
      </div>

      {found.length === 0 ? (
        <p className="rounded-card bg-sand p-4 text-sm text-muted">찾는 조건에 맞는 곳이 없어요.</p>
      ) : (
        <ul className="space-y-3">
          {found.slice(0, shown).map((p) => (
            <li key={`${p.section}-${p.id}`} className="flex gap-3 rounded-card border border-line bg-surface p-3">
              {p.photo_url ? (
                <img src={p.photo_url} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-card object-cover sm:h-20 sm:w-24" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-card bg-sand text-xs text-muted sm:h-20 sm:w-24">{p.section}</div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold">
                  {p.name} <span className="text-xs font-normal text-muted">{p.section} · {p.area}</span>
                </p>
                {p.description && <p className="line-clamp-2 text-sm text-muted">{p.description}</p>}
                <p className="text-xs text-muted">
                  {[p.address, p.phone].filter(Boolean).join(" · ") || "주소 · 전화 없음"}
                  {p.photo_credit && ` · 사진 ${p.photo_credit}`}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {p.edited.length > 0 && (
                    <span className="rounded-pill bg-secondary/15 px-2.5 py-0.5 text-xs text-secondary">관리자가 고침: {p.edited.map((f) => FIELD_LABELS[f] ?? f).join(", ")}</span>
                  )}
                  {p.problems.map((problem) => (
                    <span key={problem} className="rounded-pill bg-primary/10 px-2.5 py-0.5 text-xs text-primary-dark">
                      {problem}
                    </span>
                  ))}
                  <a href={kakaoMapUrl(p.name, p.lat, p.lng)} target="_blank" rel="noreferrer" className="text-xs text-muted underline hover:text-ink">
                    지도에서 보기
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {found.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className={chip(false)}>
          더 보기 ({found.length - shown}곳 남음)
        </button>
      )}
    </div>
  );
}
