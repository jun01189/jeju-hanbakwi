// 4. 양조장 지도 — 그림이 아닌 실제 지도(iframe)와 지도 서비스 연결로 위치를 보여 줍니다.
import type { Metadata } from "next";
import { Bus } from "lucide-react";
import { MapLinks } from "@/components/sool/MapLinks";
import { PlaceMap } from "@/components/sool/PlaceMap";
import { SOOL_BREWERIES } from "@/lib/sool/data";

export const metadata: Metadata = { title: "양조장 지도" };

export default function SoolBreweriesPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">제주 양조장 지도</h1>
        <p className="max-w-2xl text-muted">
          술이 만들어지는 곳을 직접 찾아가 보세요. 견학과 체험은 양조장마다 운영 방식이 달라 방문 전에 꼭 확인해 주세요.
        </p>
      </section>

      <p className="flex items-start gap-2 rounded-card bg-surface p-4 text-sm">
        <Bus size={18} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
        시음이 포함된 프로그램은 성인만 참여할 수 있어요. 양조장에 갈 때는 버스·택시 같은 대중교통을 이용해 주세요.
      </p>

      <PlaceMap places={SOOL_BREWERIES} mapTitle="양조장 지도" />

      <section className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          <strong>제주의 다른 양조장 찾아보기</strong>
          <span className="text-muted"> · 지도 서비스에서 &lsquo;제주 양조장&rsquo;으로 검색합니다</span>
        </p>
        <MapLinks query="제주 양조장" label="제주 양조장" />
      </section>
    </div>
  );
}
