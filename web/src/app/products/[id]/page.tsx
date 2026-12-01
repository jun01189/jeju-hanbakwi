// ② 제품 1종 = 1페이지. 주소의 id 로 서버(GET /note/products/{id})에서 받아 옵니다.
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { ProductDetailView } from "@/components/note/ProductDetailView";

export const metadata: Metadata = { title: "제품 맛 프로필" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdultOnly>
      <ProductDetailView id={id} />
    </AdultOnly>
  );
}
