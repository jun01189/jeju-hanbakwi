// ② 맛 프로필 목록 — 기획안 2장. 제품 7종(영상 소개 기준). 자료는 서버(GET /note/products).
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { ProductListView } from "@/components/note/ProductListView";

export const metadata: Metadata = { title: "맛 프로필" };

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">맛 프로필</h1>
        <p className="max-w-2xl text-muted">
          와인 테이스팅 노트처럼 맛을 미리 알아보고, 술에 담긴 제주 이야기를 함께 읽어 보세요. 도수·원료·맛 수치는 기업이 확인해 준 값만
          적습니다.
        </p>
      </section>
      <AdultOnly>
        <ProductListView />
      </AdultOnly>
    </div>
  );
}
