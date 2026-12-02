// ③ 내 위치로 찾기 — GPS(또는 출발점)에서 가까운 제주 양조장 추천 + 공식 판매처 · 선물 안내. 자료는 서버(/note/shops, /note/shops/nearby).
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { WhereView } from "@/components/note/WhereView";

export const metadata: Metadata = { title: "내 위치로 찾기" };

export default function WherePage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">내 위치로 찾기</h1>
        <p className="max-w-2xl text-muted">&ldquo;지금 여기서 가까운 제주 술은 어디 있지?&rdquo; 내 위치(GPS)를 켜면 가까운 양조장과 그곳에서 빚는 술을 골라 드려요.</p>
      </section>
      <AdultOnly>
        <WhereView />
      </AdultOnly>
    </div>
  );
}
