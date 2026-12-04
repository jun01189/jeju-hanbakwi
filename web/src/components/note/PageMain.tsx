"use client";

// 본문 칸. 주소에 따라 너비가 달라서(pageWidthClass) 주소를 읽을 수 있는 화면 쪽 부품으로 뺐습니다.
import { usePathname } from "next/navigation";
import { pageWidthClass } from "@/lib/note/pure";

export function PageMain({ children }: { children: React.ReactNode }) {
  return <main className={`mx-auto w-full ${pageWidthClass(usePathname())} flex-1 px-4 pb-16 pt-8`}>{children}</main>;
}
