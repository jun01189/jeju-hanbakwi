// ⑤ 양조장 여행 — 세 가지(어디에서 — 내 위치 또는 지역 · 하고 싶은 것 · 궁금한 술)로
// 운영이 확인된 제주 양조장 가운데 가기 좋은 한 곳과 다른 후보를 골라 줍니다. 시음이 들어가는 화면이라 성인 확인 뒤에 보여 줍니다.
import type { Metadata } from "next";
import { AdultOnly } from "@/components/note/AdultOnly";
import { BreweryTripView } from "@/components/note/BreweryTripView";

export const metadata: Metadata = { title: "양조장 여행" };

export default function TripPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">양조장 여행</h1>
        <p className="max-w-2xl text-muted">
          내 위치나 지역, 무엇을 하고 싶은지, 어떤 술이 궁금한지만 고르면 가기 좋은 양조장 한 곳과 다른 후보를 골라 드려요. 내 위치로 찾으면 거리 · 이동 시간도 함께 알려 드려요.
        </p>
      </section>
      <AdultOnly>
        <BreweryTripView />
      </AdultOnly>
    </div>
  );
}
