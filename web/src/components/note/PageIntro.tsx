"use client";

// 각 화면 맨 위 제목 · 소개 한 줄. page.tsx 는 서버에서 그리는 부품이라 언어를 모르므로, 문구는 여기(브라우저)에서 사전으로 고릅니다.
import { useT } from "@/hooks/useI18n";
import type { Dict } from "@/i18n";

export function PageIntro({ page, wide = true }: { page: keyof Dict["pages"]; wide?: boolean }) {
  const { title, lead } = useT().pages[page];
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
      <p className={`${wide ? "max-w-2xl " : ""}text-muted`}>{lead}</p>
    </section>
  );
}
