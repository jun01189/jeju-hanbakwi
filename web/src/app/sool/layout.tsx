// 전통주 기초 화면(참고) 공통 틀: 위에는 메뉴 줄. 학습용 표시 · 건강 경고는 사이트 공통 푸터(SiteFooter)가 모든 쪽에 붙입니다.
import type { Metadata } from "next";
import { SoolSubNav } from "@/components/sool/SoolSubNav";

export const metadata: Metadata = {
  title: { default: "제주 전통주", template: "%s | 제주 전통주" },
  description: "제주 전통주의 정의와 이야기, 축제, 판매처, 양조장 지도, 나만의 술 찾기",
};

export default function SoolLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SoolSubNav />
      {children}
    </div>
  );
}
