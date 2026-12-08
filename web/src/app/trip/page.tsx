// ⑤ 양조장 여행 — 세 가지(어디에서 — 내 위치 또는 지역 · 하고 싶은 것 · 궁금한 술)로
// 운영이 확인된 제주 양조장 가운데 가기 좋은 한 곳과 다른 후보를 골라 줍니다. 시음이 들어가는 화면이라 성인 확인 뒤에 보여 줍니다.
import type { Metadata } from "next";
import { PageIntro } from "@/components/note/PageIntro";
import { AdultOnly } from "@/components/note/AdultOnly";
import { BreweryTripView } from "@/components/note/BreweryTripView";

export const metadata: Metadata = { title: "양조장 여행" };

export default function TripPage() {
  return (
    <div className="space-y-6">
      <PageIntro page="trip" />
      <AdultOnly>
        <BreweryTripView />
      </AdultOnly>
    </div>
  );
}
