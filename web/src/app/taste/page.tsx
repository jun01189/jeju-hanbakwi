// ① 취향으로 찾기 — 기획안 1장. 향 · 맛 · 음식 · 상황 · 이야기처럼 익숙한 기준으로 고릅니다(도수·양 기준 없음).
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { TasteView } from "@/components/note/TasteView";

export const metadata: Metadata = { title: "취향으로 찾기" };

export default function TastePage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">취향으로 찾기</h1>
        <p className="max-w-2xl text-muted">
          &ldquo;전통주는 어렵다&rdquo;는 생각 대신, 좋아하는 계절과 제주 이야기로 나에게 맞는 술을 골라 보세요.
        </p>
      </section>
      <AdultOnly>
        <TasteView />
      </AdultOnly>
    </div>
  );
}
