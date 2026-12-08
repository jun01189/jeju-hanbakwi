"use client";

// ② 제품별 상세 맛 프로필 — 기획안 2장의 ①~⑧ 블록. 제품 1종 = 1페이지.
// 기업 확인 전인 칸은 '[기업 확인 중]'으로 보여 주고, 값을 짐작해 채우지 않습니다.
import Link from "next/link";
import type { ReactNode } from "react";
import { Loadable } from "@/components/sool/Loadable";
import { useT } from "@/hooks/useI18n";
import { useNoteProduct } from "@/hooks/useNote";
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
  const t = useT();
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-1.5">
          <dt className="text-muted">{label}</dt>
          <dd className={value ? "text-right" : "text-right text-primary-dark"}>{value ? value : t.products.pending}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductDetailView({ id }: { id: string }) {
  const state = useNoteProduct(id);
  const t = useT();

  return (
    <Loadable {...state}>
      {(p) => (
        <div className="space-y-4">
          <Link href="/taste" className="text-sm text-secondary underline">
            {t.products.back}
          </Link>
          <header className="space-y-1">
            <p className="text-sm font-semibold text-secondary">{t.products.series[p.series]}</p>
            <h1 className="text-2xl font-extrabold md:text-3xl">{p.name}</h1>
          </header>

          <Block no="①" title={t.products.poemTitle} source={t.products.srcCreated}>
            <p className="text-lg italic">“{p.poem}”</p>
          </Block>

          <div className="grid gap-4 md:grid-cols-2">
            <Block no="②" title={t.products.basicTitle} source={t.products.srcCompanyRequired}>
              <Rows rows={[[t.products.rowName, p.name], [t.products.rowKind, p.kind], [t.products.rowAbv, p.abv], [t.products.rowIngredients, p.ingredients], [t.products.rowOrigin, p.origin], [t.products.rowVolume, p.volume]]} />
            </Block>
            <Block no="③" title={t.products.tasteTitle} source={t.products.srcCompanyValue}>
              <TasteRadar taste={p.taste} />
            </Block>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Block no="④" title={t.products.notesTitle} source={t.products.srcCompanyDesc}>
              <Rows rows={[[t.products.rowFirst, p.notes.first], [t.products.rowPalate, p.notes.palate], [t.products.rowFinish, p.notes.finish]]} />
            </Block>
            <Block no="⑤" title={t.products.pairingTitle} source={t.products.srcCompanyChecked}>
              <Rows rows={[[t.products.rowPairing, p.pairing]]} />
            </Block>
          </div>

          <Block no="⑥" title={t.products.storyTitle} source={t.products.srcCreatedOfficial}>
            <p className="text-sm">{p.story}</p>
          </Block>

          <Block no="⑦" title={t.products.servingTitle} source={t.products.srcCompanyChecked}>
            <Rows rows={[[t.products.rowTemp, p.serving.temperature], [t.products.rowGlass, p.serving.glass], [t.products.rowStorage, p.serving.storage]]} />
          </Block>

          <Block no="⑧" title={t.products.responsibleTitle} source={t.products.srcFixed}>
            <p className="text-sm">{t.products.responsibleBody}</p>
          </Block>

          <p className="text-xs text-muted">{t.products.sourceLine(p.checked_at || t.products.pending)}</p>
        </div>
      )}
    </Loadable>
  );
}
