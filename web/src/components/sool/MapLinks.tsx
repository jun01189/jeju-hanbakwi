// 네이버·카카오·구글 지도 검색 결과로 연결하는 버튼 세 개 (더술닷컴 '위치안내' 줄을 참고).
import { ExternalLink } from "lucide-react";
import { MAP_PROVIDERS, mapSearchUrl } from "@/lib/sool/maps";

export function MapLinks({ query, label }: { query: string; label: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {MAP_PROVIDERS.map((provider) => (
        <a
          key={provider.id}
          href={mapSearchUrl(provider.id, query)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label} — ${provider.label}에서 보기 (새 창)`}
          className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-secondary hover:text-secondary"
        >
          {provider.label}
          <ExternalLink size={12} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
