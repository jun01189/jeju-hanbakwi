"use client";

// ② 맛 프로필 목록 — 꽃술 3종, 푸드페어링 4종 (영상 소개 기준).
import { Loadable } from "@/components/sool/Loadable";
import { useNoteProducts } from "@/hooks/useNote";
import { ProductCard } from "./ProductCard";

export function ProductListView() {
  const state = useNoteProducts();
  return (
    <Loadable {...state} empty="등록된 제품이 없어요.">
      {(products) => (
        <div className="space-y-8">
          {(["꽃술", "푸드페어링"] as const).map((series) => {
            const items = products.filter((p) => p.series === series);
            return (
              <section key={series} className="space-y-3">
                <h2 className="text-lg font-bold">
                  {series} {items.length}종
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </Loadable>
  );
}
