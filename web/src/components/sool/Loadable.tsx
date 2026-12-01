// 서버에서 불러온 값을 보여 줄 때 늘 필요한 세 상태(불러오는 중 · 오류 · 결과 없음)를 한곳에서 그립니다.
// 서버가 꺼져 있어도 화면이 죽지 않고 안내 문구가 나오게 합니다.
import type { ReactNode } from "react";

const box = "rounded-card border border-line bg-surface p-6 text-center text-sm";

export function Loadable<T>({
  loading,
  error,
  data,
  empty = "등록된 정보가 없습니다.",
  children,
}: {
  loading: boolean;
  error: string | null;
  data: T | null;
  empty?: string;
  children: (data: T) => ReactNode;
}) {
  if (loading) return <p className={`${box} text-muted`}>불러오는 중…</p>;
  if (error || data === null) return <p className={`${box} text-primary-dark`}>{error ?? "정보를 불러오지 못했어요."}</p>;
  if (Array.isArray(data) && data.length === 0) return <p className={`${box} text-muted`}>{empty}</p>;
  return <>{children(data)}</>;
}
