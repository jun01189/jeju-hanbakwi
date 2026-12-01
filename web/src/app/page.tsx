// 첫 화면: 인사 + 한 줄 소개 + 서버 연결 표시 + 검색바 → 테마 칩(서버에서 관광지 불러오기)
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { ServerStatusBadge } from "@/components/ServerStatusBadge";
import { ThemeSpots } from "@/components/ThemeSpots";
import { BRAND } from "@/lib/brand";

const THEMES = ["바다", "오름", "숲", "폭포", "카페", "드라이브"];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-4 pt-2">
        <h1 className="text-3xl font-extrabold md:text-4xl">{BRAND.greeting}</h1>
        <p className="text-muted">{BRAND.description}</p>
        <p className="text-sm text-muted">만든 사람: {BRAND.author}</p>
        <ServerStatusBadge />
        <SearchBar />
      </section>

      <section aria-label="테마" className="space-y-3">
        <h2 className="text-lg font-bold">테마로 찾기</h2>
        <ThemeSpots themes={THEMES} />
      </section>

      <Link
        href="/sool"
        className="block rounded-card border border-line bg-surface p-5 transition-colors hover:border-primary"
      >
        <span className="text-sm font-semibold text-secondary">제주 전통주</span>
        <span className="mt-1 block text-lg font-bold">오메기술·고소리술, 제주 술 이야기를 만나 보세요</span>
        <span className="mt-1 block text-sm text-muted">전통주란 · 축제 · 판매처 · 양조장 지도 · 나만의 술 찾기</span>
      </Link>
    </div>
  );
}
