// ① 취향으로 찾기 — 와인처럼 맛 구조와 도수의 높낮이로 제주 전통주 29종 가운데 고릅니다(마시는 양은 묻지 않음).
import type { Metadata } from "next";
import { PageIntro } from "@/components/note/PageIntro";
import { AdultOnly } from "@/components/note/AdultOnly";
import { TasteView } from "@/components/note/TasteView";

export const metadata: Metadata = { title: "취향으로 찾기" };

export default function TastePage() {
  return (
    <div className="space-y-6">
      <PageIntro page="taste" />
      <AdultOnly>
        <TasteView />
      </AdultOnly>
    </div>
  );
}
