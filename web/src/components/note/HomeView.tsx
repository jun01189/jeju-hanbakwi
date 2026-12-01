"use client";

// 홈 — 제주 술 이야기 한 편의 시(메인 비주얼), 알기 · 찾기 · 경험하기 흐름, 제주 사계절 꽃 달력.
import Link from "next/link";
import { BookOpen, Compass, Flower2, MapPinned, Route } from "lucide-react";
import { Loadable } from "@/components/sool/Loadable";
import { useNoteHome } from "@/hooks/useNote";
import { BRAND, NOTE_MENU } from "@/lib/brand";

const FLOWS = [
  { title: "알다", body: "전통주가 어렵게 느껴진다면, 취향과 맛 이야기로 시작해요.", menus: [0, 1], icon: BookOpen },
  { title: "찾다", body: "제주 술을 어디서 만날 수 있는지 지도로 찾아요.", menus: [2], icon: MapPinned },
  { title: "경험하다", body: "양조장 이야기를 읽고, 제주 여행 코스 속에서 만나요.", menus: [3, 4], icon: Route },
];

const SEASON_COLOR: Record<string, string> = {
  겨울: "border-t-[#c0392b]",
  봄: "border-t-[#e6b800]",
  가을: "border-t-[#9aa5b1]",
};

export function HomeView() {
  const state = useNoteHome();

  return (
    <div className="space-y-12">
      <Loadable {...state}>
        {(home) => (
          <section className="rounded-card bg-surface px-6 py-10 text-center md:py-16">
            <p className="text-sm font-semibold text-secondary">{BRAND.tagline}</p>
            <h1 className="mt-2 text-3xl font-extrabold md:text-5xl">{home.hero.title}</h1>
            <div className="mx-auto mt-6 max-w-md space-y-1 text-lg leading-relaxed md:text-xl">
              {home.hero.poem.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{home.hero.poem_note}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              <Link href="/taste" className="inline-flex items-center gap-1 rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
                <Compass size={16} aria-hidden="true" /> 내 취향 찾기
              </Link>
              <Link href="/trip" className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-5 py-2.5 text-sm font-semibold hover:border-primary">
                <Route size={16} aria-hidden="true" /> 양조장 여행 코스
              </Link>
            </div>
            <p className="mt-6 text-xs text-muted">만든 사람: {BRAND.author}</p>
          </section>
        )}
      </Loadable>

      <section aria-label="알기 · 찾기 · 경험하기" className="grid gap-4 md:grid-cols-3">
        {FLOWS.map(({ title, body, menus, icon: Icon }) => (
          <article key={title} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
            <Icon size={28} className="text-secondary" aria-hidden="true" />
            <h2 className="text-xl font-extrabold">{title}</h2>
            <p className="text-sm text-muted">{body}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              {menus.map((index) => (
                <Link key={NOTE_MENU[index].href} href={NOTE_MENU[index].href} className="rounded-pill bg-sand px-3 py-1.5 text-sm font-semibold text-secondary hover:text-primary">
                  {NOTE_MENU[index].label} →
                </Link>
              ))}
            </div>
          </article>
        ))}
      </section>

      <Loadable {...state}>
        {(home) => (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Flower2 size={20} className="text-primary" aria-hidden="true" /> 제주 사계절 꽃 달력
            </h2>
            <ol className="grid gap-3 md:grid-cols-3">
              {home.flowers.map((flower) => (
                <li key={flower.id} className={`rounded-card border border-line border-t-4 bg-surface p-5 ${SEASON_COLOR[flower.season] ?? ""}`}>
                  <p className="text-xs font-semibold text-muted">{flower.season}</p>
                  <h3 className="text-lg font-bold">{flower.name}</h3>
                  <p className="mt-1 text-sm">{flower.story}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </Loadable>
    </div>
  );
}
