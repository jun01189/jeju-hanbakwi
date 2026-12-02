// ⑤ 양조장 여행 — 양조장을 찾는 손님 기준 문항(출발지 · 시간 · 하고 싶은 것 · 궁금한 술 · 요일 · 이동 방법)으로
// 운영이 확인된 제주 양조장만 이어 시간표가 있는 코스를 짭니다. 시음이 들어가는 화면이라 성인 확인 뒤에 보여 줍니다.
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdultOnly } from "@/components/note/AdultOnly";
import { BreweryTripView } from "@/components/note/BreweryTripView";

export const metadata: Metadata = { title: "양조장 여행" };

export default function TripPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">양조장 여행</h1>
        <p className="max-w-2xl text-muted">
          어디서 출발해 얼마나 둘러볼지, 양조장에서 무엇을 하고 싶은지 고르면 이동 시간 · 방문 시간 · 점심까지 넣은 양조장 코스를 짜 드려요.
        </p>
      </section>
      <AdultOnly>
        {/* 공유 주소의 ?start=… 를 읽는 화면이라 Suspense 로 감쌉니다(Next.js 정적 빌드 규칙) */}
        <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
          <BreweryTripView />
        </Suspense>
      </AdultOnly>
    </div>
  );
}
