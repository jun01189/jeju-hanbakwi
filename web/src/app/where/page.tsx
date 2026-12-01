// ③ 어디서 사나요 — 기획안 3장. 판매처 · 지도 · 선물 꾸러미. 자료는 서버(GET /note/shops).
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { WhereView } from "@/components/note/WhereView";

export const metadata: Metadata = { title: "어디서 사나요" };

export default function WherePage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">어디서 사나요</h1>
        <p className="max-w-2xl text-muted">&ldquo;제주 술을 어디서 살 수 있지?&rdquo; 여행 동선 위에서 구매처를 찾아보세요.</p>
      </section>
      <AdultOnly>
        <WhereView />
      </AdultOnly>
    </div>
  );
}
