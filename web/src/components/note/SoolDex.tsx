"use client";

// ② 제주 술 도감 — 제주 술 29종을 사진 · 이름 · 도수 · 만든 곳만으로 한눈에.
// 맛을 자세히 고르는 일은 '취향으로 찾기'가 맡고, 여기는 가볍게 둘러보는 곳이라 글을 짧게 둡니다.
// 자료는 취향 찾기와 같은 서버 주소(GET /note/taste)의 분류별 술 목록.
import { useState } from "react";
import { Loadable } from "@/components/sool/Loadable";
import { useT } from "@/hooks/useI18n";
import { useNoteTaste } from "@/hooks/useNote";
import { dexEntries } from "@/lib/note/pure";
import { DrinkPhoto } from "./TasteView";

const chip = "shrink-0 rounded-pill border px-3 py-1 text-xs font-semibold transition-colors";

export function SoolDex() {
  const state = useNoteTaste();
  const t = useT();
  const [categoryId, setCategoryId] = useState<string | null>(null);

  return (
    <Loadable {...state}>
      {(data) => {
        const all = dexEntries(data.categories);
        const list = dexEntries(data.categories, categoryId);
        return (
          <div className="space-y-5">
            {/* 분류 고르기 — 고르지 않으면 전부. 휴대폰은 손가락으로 밀고, 넓은 화면은 마우스로 밀 수 없으니 줄을 바꿔 다 보여 줌 */}
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t.products.filterAria}>
              <button
                type="button"
                onClick={() => setCategoryId(null)}
                aria-pressed={categoryId === null}
                className={`${chip} ${categoryId === null ? "border-primary bg-primary text-white" : "border-line hover:border-primary"}`}
              >
                {t.products.all} {all.length}
              </button>
              {data.categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(c.id)}
                  aria-pressed={categoryId === c.id}
                  className={`${chip} ${categoryId === c.id ? "border-primary bg-primary text-white" : "border-line hover:border-primary"}`}
                >
                  {c.name} {c.drinks.length}
                </button>
              ))}
            </div>

            {list.length === 0 ? (
              <p className="rounded-card border border-line bg-surface p-6 text-center text-sm text-muted">{t.products.dexEmpty}</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {list.map((d) => (
                  <li key={d.id} className="overflow-hidden rounded-card border border-line bg-surface">
                    <div className="relative">
                      <DrinkPhoto drink={d} className="h-40 p-3" />
                      <span className="absolute left-2 top-2 font-serif text-xs text-gold">No.{String(d.no).padStart(2, "0")}</span>
                    </div>
                    <div className="space-y-1 border-t border-line p-3">
                      <h3 className="truncate font-serif font-bold" title={d.name}>
                        {d.name}
                      </h3>
                      <p className="truncate text-xs text-muted">
                        {d.abv === null ? t.products.abvUnknown : `${d.abv}%`}
                        {d.maker && ` · ${d.maker}`}
                      </p>
                      <p className="truncate text-xs text-primary" title={d.categoryName}>
                        {d.categoryName}
                      </p>
                      {d.photo && (
                        <a
                          href={d.photo.product_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block pt-1 text-[0.6875rem] text-muted underline-offset-2 hover:text-primary hover:underline"
                        >
                          {t.products.moreAtTheSool}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted">{data.drink_photo_note}</p>
          </div>
        );
      }}
    </Loadable>
  );
}
