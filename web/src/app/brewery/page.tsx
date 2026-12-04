// ④ 양조장 이야기 — 한 기업이 아니라, 제주 증류주의 역사와 그 길을 잇는 제주 양조장 전체를 소개합니다. 자료는 서버(GET /note/brewery).
import type { Metadata } from "next";
import { BreweryView } from "@/components/note/BreweryView";

export const metadata: Metadata = { title: "양조장 이야기" };

export default function BreweryPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-2xl font-extrabold md:text-3xl">양조장 이야기</h1>
        <p className="max-w-2xl text-muted">고려 시대부터 이어진 제주 증류주의 길과, 그 길을 잇는 제주 양조장의 이야기입니다.</p>
      </section>
      <BreweryView />
    </div>
  );
}
