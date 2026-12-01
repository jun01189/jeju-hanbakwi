"use client";

// 맨 위 메뉴. 기획안의 다섯 메뉴를 보여 주고, 지금 보고 있는 메뉴를 표시합니다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NOTE_MENU } from "@/lib/brand";

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="주 메뉴" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4">
      {NOTE_MENU.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-pill px-3 py-1.5 text-sm font-semibold transition-colors ${
              active ? "bg-primary text-white" : "text-ink hover:bg-sand hover:text-primary"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
