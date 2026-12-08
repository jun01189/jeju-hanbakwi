import type { Metadata, Viewport } from "next";
import { Noto_Serif_KR } from "next/font/google";
import "./globals.css";
import { AdultGate } from "@/components/note/AdultGate";
import { GuideChat } from "@/components/note/GuideChat";
import { PageMain } from "@/components/note/PageMain";
import { SiteFooter } from "@/components/note/SiteFooter";
import { SiteHeader } from "@/components/note/SiteHeader";
import { BRAND } from "@/lib/brand";

// 제목용 명조체. next/font 가 빌드할 때 받아 우리 서버에서 내줍니다(한글 글꼴이라 미리 받기는 끔)
const serif = Noto_Serif_KR({ weight: ["400", "600", "700"], display: "swap", preload: false, variable: "--font-noto-serif" });

// 카카오톡 · SNS 에 주소를 보냈을 때 미리보기(제목 · 설명 · 대표 사진). 사진은 app/opengraph-image.jpg(1200×630)를 Next 가 자동으로 붙입니다.
// 미리보기 사진 주소는 절대 주소여야 해서 metadataBase 를 둡니다(배포 주소. 다른 주소로 배포하면 NEXT_PUBLIC_SITE_URL 로 바꿈)
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://jeju-sool-note-web-three.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND.name} - ${BRAND.tagline}`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: `${BRAND.name} - ${BRAND.tagline}`,
    description: BRAND.description,
    locale: "ko_KR",
  },
  twitter: { card: "summary_large_image", title: `${BRAND.name} - ${BRAND.tagline}`, description: BRAND.description },
};

export const viewport: Viewport = { themeColor: "#2c2a1d" };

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
        <SiteHeader />
        <PageMain>{children}</PageMain>
        <SiteFooter />
        {/* 모든 화면 오른쪽 아래 술길 안내 챗봇 (성인 확인 뒤에만 보임) */}
        <GuideChat />
        <AdultGate />
      </body>
    </html>
  );
}
