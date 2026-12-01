// 전통주 홈. 더술닷컴 첫 화면 구성(소개 문구 → 바로가기 카드 → 위치안내 줄 → 소식)을 참고해
// 제주 한 곳에 집중한 내용으로 바꿨습니다.
import Link from "next/link";
import { BookOpen, CalendarDays, MapPinned, Sparkles, Store } from "lucide-react";
import { MapLinks } from "@/components/sool/MapLinks";
import { SOOL_EVENTS } from "@/lib/sool/data";
import { EVENT_STATUS_LABEL, eventStatus } from "@/lib/sool/events";

const QUICK_LINKS = [
  { href: "/sool/about", title: "전통주란?", body: "법이 정한 전통주의 뜻과 제주 술 이야기", icon: BookOpen },
  { href: "/sool/festivals", title: "축제·행사", body: "우리술 대축제와 양조장 투어 소식", icon: CalendarDays },
  { href: "/sool/shops", title: "판매처", body: "제주 전통주를 살 수 있는 곳", icon: Store },
  { href: "/sool/breweries", title: "양조장 지도", body: "제주 양조장 위치와 방문 정보", icon: MapPinned },
];

// 더술닷컴 '양조장 및 전통주 판매처 위치안내' 줄처럼 지도 서비스 검색으로 바로 연결합니다
const LOCATION_ROWS = [
  { label: "제주 양조장", query: "제주 양조장" },
  { label: "제주 전통주 판매처", query: "제주 전통주 판매" },
];

export default function SoolHomePage() {
  const latestEvents = SOOL_EVENTS.slice(0, 3);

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

      <section aria-label="바로가기" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

      <Link
        href="/sool/finder"
        className="flex flex-col gap-3 rounded-card bg-primary p-6 text-white md:flex-row md:items-center md:justify-between"
      >
        <span>
          <span className="flex items-center gap-2 text-sm font-semibold opacity-90">
            <Sparkles size={16} aria-hidden="true" /> 제주 술 소믈리에 테스트
          </span>
          <span className="mt-1 block text-xl font-extrabold">나에게 잘 맞는 제주 술은?</span>
          <span className="mt-1 block text-sm opacity-90">맛 취향 네 가지로 어울리는 전통주 종류를 찾아보세요.</span>
        </span>
        <span className="self-start rounded-pill bg-white px-5 py-2.5 text-sm font-semibold text-primary md:self-center">
          나만의 술 찾기
        </span>
      </Link>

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
        <ul className="divide-y divide-line rounded-card border border-line bg-surface">
          {latestEvents.map((event) => (
            <li key={event.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-medium">{event.name}</span>
              <span className="text-sm text-muted">
                {event.period} · {EVENT_STATUS_LABEL[eventStatus(event.endDate)]}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
