// ② 제주 술 도감 — 제주 술 29종을 사진과 함께 한눈에. 자료는 서버(GET /note/taste)의 분류별 술 목록.
// (예전 '맛 프로필' 목록의 탐라아라길 제품 7종은 '취향으로 찾기' 아래 '탐라아라길 제품 둘러보기'에 그대로 있습니다)
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { SoolDex } from "@/components/note/SoolDex";

export const metadata: Metadata = { title: "제주 술 도감" };

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">제주 술 도감</h1>
        <p className="max-w-2xl text-muted">제주에서 빚은 술 29종을 사진으로 가볍게 둘러보세요. 내 입맛에 맞는 술은 ‘취향으로 찾기’에서 골라 드려요.</p>
      </section>
      <AdultOnly>
        <SoolDex />
      </AdultOnly>
    </div>
  );
}
