// 전통주 홈. 더술닷컴 첫 화면 구성(소개 문구 → 바로가기 카드 → 위치안내 줄 → 소식)을 참고해
// 제주 한 곳에 집중한 내용으로 바꿨습니다.
import Link from "next/link";
import { BookOpen, CalendarDays } from "lucide-react";
import { MapLinks } from "@/components/sool/MapLinks";
import { SoolEventList } from "@/components/sool/SoolEventList";

const QUICK_LINKS = [
  { href: "/sool/about", title: "전통주란?", body: "법이 정한 전통주의 뜻과 제주 술 이야기", icon: BookOpen },
  { href: "/sool/festivals", title: "축제·행사", body: "우리술 대축제와 양조장 투어 소식", icon: CalendarDays },
];

// 더술닷컴 '양조장 및 전통주 판매처 위치안내' 줄처럼 지도 서비스 검색으로 바로 연결합니다
const LOCATION_ROWS = [
  { label: "제주 양조장", query: "제주 양조장" },
  { label: "제주 전통주 판매처", query: "제주 전통주 판매" },
];

export default function SoolHomePage() {
  return (
    <div className="space-y-10">
      <section className="space-y-3 pt-2">
        <p className="text-sm font-semibold text-secondary">제주 술 이야기</p>
        <h1 className="text-3xl font-extrabold md:text-4xl">제주 전통주, 알고 · 찾고 · 경험하기</h1>
        <p className="max-w-2xl text-muted">
          차조로 빚은 오메기술, 고소리로 내린 고소리술처럼 제주의 땅과 사람이 만든 술을 소개합니다. 공공 자료와
          양조장 정보를 바탕으로, 술에 담긴 제주 이야기를 함께 전해요.
        </p>
      </section>

      <section aria-label="바로가기" className="grid gap-3 sm:grid-cols-2">
        {QUICK_LINKS.map(({ href, title, body, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-5 transition-colors hover:border-primary"
          >
            <span>
              <span className="block font-bold">{title}</span>
              <span className="mt-1 block text-sm text-muted">{body}</span>
            </span>
            <Icon size={32} className="shrink-0 text-secondary group-hover:text-primary" aria-hidden="true" />
          </Link>
        ))}
      </section>


      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          양조장 및 전통주 판매처 <span className="text-primary">위치안내</span>
        </h2>
        <div className="grid gap-3 rounded-card border border-line bg-surface p-5 md:grid-cols-2">
          {LOCATION_ROWS.map((row) => (
            <div key={row.label} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-semibold">{row.label}</span>
              <MapLinks query={row.query} label={row.label} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-bold">축제·행사 소식</h2>
          <Link href="/sool/festivals" className="text-sm text-secondary underline">
            전체 보기
          </Link>
        </div>
        <SoolEventList compact />
      </section>
    </div>
  );
}
