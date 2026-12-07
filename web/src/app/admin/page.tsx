// 관리자 화면. 메뉴에는 넣지 않습니다 — 그래도 막는 일은 서버가 합니다(GET /admin/* 401 · 403).
import type { Metadata } from "next";
import { AdminView } from "@/components/admin/AdminView";

export const metadata: Metadata = { title: "관리자", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminView />;
}
