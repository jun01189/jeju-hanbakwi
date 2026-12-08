"use client";

// 맨 위 머리줄(서비스 이름 + 메뉴).
// 첫 화면("/")에서는 참고 이미지처럼 배경 사진이 메뉴 줄 뒤까지 이어지도록, 머리줄을 사진 위에 투명하게 띄웁니다.
// 조금이라도 내려가면(또는 다른 화면에서는) 늘 보던 반투명 바탕 · 아래 선으로 돌아와 글자가 잘 읽히게 합니다.
// 글자를 110%로 키운 뒤 태블릿 폭에서는 이름 · 메뉴 한 줄이 넘쳐서, 한 줄 배치는 넓은 화면(lg)에서만 씁니다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/hooks/useI18n";
import { pageWidthClass } from "@/lib/note/pure";
import { LangSelect } from "./LangSelect";
import { SiteNav } from "./SiteNav";

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const t = useT();

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const overPhoto = isHome && !scrolled;

  return (
    <header
      className={`${isHome ? "fixed inset-x-0" : "sticky"} top-0 z-40 border-b transition-colors duration-300 ${
        overPhoto ? "border-olive/25 bg-transparent" : "border-line bg-page/90 backdrop-blur-md"
      }`}
    >
      <div className={`mx-auto flex ${pageWidthClass(pathname)} flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 lg:flex-nowrap lg:py-4`}>
        <Link href="/" className="group order-1 flex min-w-0 items-baseline gap-2 whitespace-nowrap">
          <span className={`font-serif text-xl font-bold tracking-tight ${overPhoto ? "text-olive" : "text-ink"}`}>{t.brand.name}</span>
          <span className="hidden text-[0.625rem] font-semibold uppercase tracking-[0.3em] text-gold sm:inline">Jeju Sool Note</span>
        </Link>
        <SiteNav />
        <LangSelect overPhoto={overPhoto} className="order-2 ml-auto lg:order-3 lg:ml-0" />
      </div>
    </header>
  );
}
