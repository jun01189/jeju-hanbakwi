"use client";

// 전통주 화면의 메뉴 줄. 지금 보고 있는 메뉴를 주황색 칩으로 표시합니다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SOOL_MENU } from "@/lib/sool/data";
import { chip } from "@/components/ui";

export function SoolSubNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="전통주 메뉴" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
      {SOOL_MENU.map((item) => {
        const active = pathname === item.href;
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={chip(active)}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
