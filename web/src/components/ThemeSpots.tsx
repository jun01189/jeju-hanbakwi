"use client";

// 테마 칩을 고르면 서버(GET /spots?theme=)에서 그 테마의 관광지를 불러와 보여 줍니다.
import { useState } from "react";
import { MapPin } from "lucide-react";
import { useApi } from "@/hooks/useApi";
import { getSpots } from "@/lib/api";
import { ThemeChips } from "./ThemeChips";

export function ThemeSpots({ themes }: { themes: string[] }) {
  const [theme, setTheme] = useState(themes[0]);
  const { loading, data, error } = useApi(`spots:${theme}`, () => getSpots({ theme, size: 6 }));

  return (
    <div className="space-y-4">
      <ThemeChips themes={themes} selected={theme} onSelect={setTheme} />

      {loading && <p className="text-sm text-muted">관광지를 불러오는 중…</p>}

      {error && <p className="rounded-card border border-line bg-surface p-4 text-sm text-primary-dark">{error}</p>}

      {data && data.items.length === 0 && (
        <p className="rounded-card border border-line bg-surface p-4 text-sm text-muted">
          &lsquo;{theme}&rsquo; 테마의 관광지가 아직 없어요.
        </p>
      )}

      {data && data.items.length > 0 && (
        <>
          <p className="text-sm text-muted">
            &lsquo;{theme}&rsquo; 관광지 {data.total}곳 중 {data.items.length}곳
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((spot) => (
              <li key={spot.id} className="overflow-hidden rounded-card border border-line bg-surface">
                {spot.image_url ? (
                  // 서버가 준 사진 주소(외부 출처 포함)를 그대로 써서 next/image 설정 없이 보여 줍니다
                  <img src={spot.image_url} alt={spot.title} className="h-36 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-sand text-sm text-muted">사진 없음</div>
                )}
                <div className="space-y-1 p-4">
                  <h3 className="font-bold">{spot.title}</h3>
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <MapPin size={12} aria-hidden="true" /> {spot.area} · {spot.category}
                  </p>
                  {spot.one_liner && <p className="text-sm">{spot.one_liner}</p>}
                  {spot.image_credit && <p className="text-[0.6875rem] text-muted">사진: {spot.image_credit}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
