"use client";

// 맨 위 메뉴. 기획안의 다섯 메뉴. 지금 보고 있는 메뉴는 동백색 밑줄로 표시합니다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/hooks/useI18n";
import { NOTE_MENU } from "@/lib/brand";

export function SiteNav() {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav aria-label={t.nav.aria} className="no-scrollbar order-3 -mx-4 flex w-[calc(100%+2rem)] gap-5 overflow-x-auto px-4 lg:order-2 lg:mx-0 lg:ml-auto lg:w-auto lg:px-0 lg:gap-7">
      {NOTE_MENU.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
              active ? "border-primary text-ink" : "border-transparent text-muted hover:border-gold hover:text-ink"
            }`}
          >
            {t.nav[item.key]}
          </Link>
        );
      })}
    </nav>
  );
}
