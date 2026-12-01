// 전통주 화면 공통 틀: 위에는 메뉴 줄, 아래에는 학습용 표시와 건강 경고 문구.
// 술을 다루는 화면이라 모든 쪽에 같은 안내가 빠짐없이 붙도록 레이아웃에 둡니다.
import type { Metadata } from "next";
import { SoolSubNav } from "@/components/sool/SoolSubNav";
import { SoolNoticeFooter } from "@/components/sool/SoolNoticeFooter";

export const metadata: Metadata = {
  title: { default: "제주 전통주", template: "%s | 제주 전통주" },
  description: "제주 전통주의 정의와 이야기, 축제, 판매처, 양조장 지도, 나만의 술 찾기",
};

export default function SoolLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <SoolSubNav />
      {children}
      <SoolNoticeFooter />
    </div>
  );
}
