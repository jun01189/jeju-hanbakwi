import type { Metadata, Viewport } from "next";
import { Noto_Serif_KR } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { AdultGate } from "@/components/note/AdultGate";
import { SiteFooter } from "@/components/note/SiteFooter";
import { SiteNav } from "@/components/note/SiteNav";
import { BRAND } from "@/lib/brand";

// 제목용 명조체. next/font 가 빌드할 때 받아 우리 서버에서 내줍니다(한글 글꼴이라 미리 받기는 끔)
const serif = Noto_Serif_KR({ weight: ["400", "600", "700"], display: "swap", preload: false, variable: "--font-noto-serif" });

export const metadata: Metadata = {
  title: { default: `${BRAND.name} - ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
};

export const viewport: Viewport = { themeColor: "#1d2023" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={serif.variable}>
      <head>
        {/* 본문은 Pretendard, 제목은 Noto Serif KR(명조, 위 next/font). 불러오지 못하면 globals.css 의 대체 글꼴로 */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="@container flex min-h-screen flex-col overflow-x-clip antialiased">
        <header className="sticky top-0 z-40 border-b border-line/70 bg-sand/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:justify-between md:py-4">
            <Link href="/" className="group flex items-baseline gap-2">
              <span className="font-serif text-xl font-bold tracking-tight text-ink">{BRAND.name}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Jeju Sool Note</span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8">{children}</main>
        <SiteFooter />
        <AdultGate />
      </body>
    </html>
  );
}
