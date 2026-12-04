"use client";

// ② 제품별 상세 맛 프로필 — 기획안 2장의 ①~⑧ 블록. 제품 1종 = 1페이지.
// 기업 확인 전인 칸은 '[기업 확인 중]'으로 보여 주고, 값을 짐작해 채우지 않습니다.
import Link from "next/link";
import type { ReactNode } from "react";
import { Loadable } from "@/components/sool/Loadable";
import { useNoteProduct } from "@/hooks/useNote";
import { orPending } from "@/lib/note/pure";
import { TasteRadar } from "./TasteRadar";

function Block({ no, title, source, children }: { no: string; title: string; source: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-card border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-bold">
          <span className="text-primary">{no}</span> {title}
        </h2>
        <span className="shrink-0 rounded-pill bg-sand px-2 py-0.5 text-[0.6875rem] text-muted">{source}</span>
      </div>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: [string, string | null][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-1.5">
          <dt className="text-muted">{label}</dt>
          <dd className={value ? "text-right" : "text-right text-primary-dark"}>{orPending(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductDetailView({ id }: { id: string }) {
  const state = useNoteProduct(id);

  return (
    <Loadable {...state}>
      {(p) => (
        <div className="space-y-4">
          <Link href="/taste" className="text-sm text-secondary underline">
            ← 탐라아라길 제품 둘러보기
          </Link>
          <header className="space-y-1">
            <p className="text-sm font-semibold text-secondary">{p.series}</p>
            <h1 className="text-2xl font-extrabold md:text-3xl">{p.name}</h1>
          </header>

          <Block no="①" title="한 줄 시" source="창작">
            <p className="text-lg italic">“{p.poem}”</p>
          </Block>

          <div className="grid gap-4 md:grid-cols-2">
            <Block no="②" title="기본 정보" source="기업 확인 필수">
              <Rows rows={[["제품명", p.name], ["주종", p.kind], ["도수", p.abv], ["원료", p.ingredients], ["원료 산지", p.origin], ["용량", p.volume]]} />
            </Block>
            <Block no="③" title="맛 프로필" source="기업 제공 값 사용">
              <TasteRadar taste={p.taste} />
            </Block>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Block no="④" title="향 노트" source="기업 설명 기반">
              <Rows rows={[["첫 향", p.notes.first], ["입안", p.notes.palate], ["마무리", p.notes.finish]]} />
            </Block>
            <Block no="⑤" title="어울리는 제주 음식" source="기업 확인">
              <Rows rows={[["푸드페어링", p.pairing]]} />
            </Block>
          </div>

          <Block no="⑥" title="제주 이야기" source="창작 + 공식 자료">
            <p className="text-sm">{p.story}</p>
          </Block>

          <Block no="⑦" title="즐기는 방법" source="기업 확인">
            <Rows rows={[["권장 온도", p.serving.temperature], ["잔", p.serving.glass], ["보관법", p.serving.storage]]} />
          </Block>

          <Block no="⑧" title="책임 음주 안내" source="고정">
            <p className="text-sm">지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요. 술 정보는 만 19세 이상 성인을 위한 안내입니다.</p>
          </Block>

          <p className="text-xs text-muted">정보 출처: 탐라아라길 농업회사법인(주) 제공 · 확인일 {orPending(p.checked_at)}</p>
        </div>
      )}
    </Loadable>
  );
}
