// 1. 전통주 정의 — 내용은 서버(GET /sool)에서 받아 옵니다. 공공 출처(법령)를 함께 보여 줍니다.
import type { Metadata } from "next";
import { SoolAbout } from "@/components/sool/SoolAbout";

export const metadata: Metadata = { title: "전통주란" };

export default function SoolAboutPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-2xl font-extrabold md:text-3xl">전통주란 무엇일까요?</h1>
        <p className="max-w-2xl text-muted">
          법에서는 전통주를 크게 두 가지로 나눕니다. 오래된 방식을 지키는 술, 그리고 그 지역 농산물로 빚는 술입니다.
        </p>
      </section>
      <SoolAbout />
    </div>
  );
}
