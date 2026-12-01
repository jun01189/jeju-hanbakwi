// 2. 전통주 관련 축제·행사 — 서버(GET /sool/events)에서 받아 오고, 진행 상태도 서버가 계산합니다.
import type { Metadata } from "next";
import { SoolEventList } from "@/components/sool/SoolEventList";

export const metadata: Metadata = { title: "축제·행사" };

export default function SoolFestivalsPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">전통주 축제·행사</h1>
        <p className="max-w-2xl text-muted">
          전통주를 직접 보고 배울 수 있는 행사를 모았습니다. 일정은 바뀔 수 있으니 방문 전 출처의 공식 공지를 확인해 주세요.
        </p>
      </section>
      <SoolEventList />
    </div>
  );
}
