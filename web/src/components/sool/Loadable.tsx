// 서버에서 불러온 값을 보여 줄 때 늘 필요한 세 상태(불러오는 중 · 오류 · 결과 없음)를 한곳에서 그립니다.
// 서버가 꺼져 있어도 화면이 죽지 않고 안내 문구가 나오게 합니다.
import type { ReactNode } from "react";
import { useLang, useT } from "@/hooks/useI18n";

const box = "rounded-card border border-line bg-surface p-6 text-center text-sm";

export function Loadable<T>({
  loading,
  error,
  data,
  empty,
  children,
}: {
  loading: boolean;
  error: string | null;
  data: T | null;
  empty?: string;
  children: (data: T) => ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  if (loading) return <p className={`${box} text-muted`}>{t.common.loading}</p>;
  // 서버 · lib/api.ts 의 오류 글은 한국어라서, 다른 언어일 때는 사전의 오류 문구를 보여 줍니다
  if (error || data === null) return <p className={`${box} text-primary-dark`}>{error && lang === "ko" ? error : t.common.loadFailed}</p>;
  if (Array.isArray(data) && data.length === 0) return <p className={`${box} text-muted`}>{empty ?? t.common.empty}</p>;
  return <>{children(data)}</>;
}
