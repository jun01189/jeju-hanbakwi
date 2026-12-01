// ⑤ 양조장 여행 — 기획안 5장. 술보다 제주의 자연 · 문화 · 이야기를 중심에 둔 코스를 추천합니다.
import type { Metadata } from "next";
import { Suspense } from "react";
import { TripView } from "@/components/note/TripView";

export const metadata: Metadata = { title: "양조장 여행" };

export default function TripPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">양조장 여행</h1>
        <p className="max-w-2xl text-muted">
          양조장 방문을 제주 여행 코스 속 한 장면으로. 여행 취향 세 가지를 고르면 제주 이야기가 담긴 코스를 추천해 드려요.
        </p>
      </section>
      {/* 공유 주소의 ?course= 를 읽는 화면이라 Suspense 로 감쌉니다(Next.js 정적 빌드 규칙) */}
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <TripView />
      </Suspense>
    </div>
  );
}
