// ⑤ 양조장 여행 — 세 가지(시간 · 하고 싶은 것 · 궁금한 술)와 내 위치(GPS)로
// 운영이 확인된 제주 양조장만 이어 시간표가 있는 코스를 짭니다. 시음이 들어가는 화면이라 성인 확인 뒤에 보여 줍니다.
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
          얼마나 둘러볼지, 무엇을 하고 싶은지, 어떤 술이 궁금한지만 고르면 지금 내 위치에서 출발하는 양조장 코스를 이동 · 방문 시간과 함께 짜 드려요.
        </p>
      </section>
      <AdultOnly>
        <BreweryTripView />
      </AdultOnly>
    </div>
  );
}
