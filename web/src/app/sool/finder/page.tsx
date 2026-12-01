// 5. 나만의 술 찾기 — 다른 사이트로 이동하지 않고 이 화면 안에서 테스트와 결과를 보여 줍니다.
import type { Metadata } from "next";
import { FinderQuiz } from "@/components/sool/FinderQuiz";

export const metadata: Metadata = { title: "나만의 술 찾기" };

export default function SoolFinderPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <FinderQuiz />
    </div>
  );
}
