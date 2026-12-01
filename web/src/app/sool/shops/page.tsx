// 3. 전통주 판매처 — 목록과 화면 안 지도를 함께 보여 줍니다.
import type { Metadata } from "next";
import { MapLinks } from "@/components/sool/MapLinks";
import { PlaceMap } from "@/components/sool/PlaceMap";
import { SOOL_SHOPS } from "@/lib/sool/data";

export const metadata: Metadata = { title: "판매처" };

export default function SoolShopsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">제주 전통주 판매처</h1>
        <p className="max-w-2xl text-muted">
          제주 술을 살 수 있는 곳입니다. 목록에서 장소를 누르면 지도가 그 위치로 움직여요. 전통주를 온라인으로 살 때는
          성인 인증이 필요합니다.
        </p>
      </section>

      <PlaceMap places={SOOL_SHOPS} mapTitle="판매처 지도" />

      <section className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          <strong>다른 판매처도 찾아보기</strong>
          <span className="text-muted"> · 지도 서비스에서 &lsquo;제주 전통주&rsquo;로 검색합니다</span>
        </p>
        <MapLinks query="제주 전통주 판매" label="제주 전통주 판매처" />
      </section>
    </div>
  );
}
