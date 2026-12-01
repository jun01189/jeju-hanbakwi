// ① 취향으로 찾기 — 와인처럼 맛 구조와 도수의 높낮이로 제주 전통주 33종 가운데 고릅니다(마시는 양은 묻지 않음).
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
          와인을 고르듯 단맛 · 산미 · 바디감 · 향 · 도수의 높낮이로, 제주 전통주 33종 가운데 나에게 맞는 술을 찾아보세요.
        </p>
      </section>
      <AdultOnly>
        <TasteView />
      </AdultOnly>
    </div>
  );
}
