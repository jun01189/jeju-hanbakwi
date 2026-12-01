// 지도 주소를 만드는 순수 함수.
// 지도를 그림으로 넣지 않고, 실제 지도 서비스와 연결하려고 주소(URL)를 만듭니다.
// 키가 필요 없는 공개 검색 주소만 씁니다.

export type MapProvider = "naver" | "kakao" | "google";

export const MAP_PROVIDERS: { id: MapProvider; label: string }[] = [
  { id: "naver", label: "네이버 지도" },
  { id: "kakao", label: "카카오맵" },
  { id: "google", label: "구글 지도" },
];

/** 검색어로 각 지도 서비스의 검색 결과 화면 주소를 만듭니다 (새 창으로 엽니다). */
export function mapSearchUrl(provider: MapProvider, query: string): string {
  const q = encodeURIComponent(query.trim());
  switch (provider) {
    case "naver":
      return `https://map.naver.com/p/search/${q}`;
    case "kakao":
      return `https://map.kakao.com/?q=${q}`;
    case "google":
      return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }
}

/**
 * 화면 안에 넣을 지도(iframe) 주소. 구글 지도의 공개 embed 주소라 키 없이 움직입니다.
 * 확대·이동이 되는 진짜 지도라서, 사용자가 다른 사이트로 나가지 않고 위치를 볼 수 있습니다.
 */
export function mapEmbedUrl(query: string, zoom = 14): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query.trim())}&z=${zoom}&output=embed`;
}
