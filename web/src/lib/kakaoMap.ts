// 카카오 지도 SDK 를 한 번만 불러오는 도구.
// 키는 코드에 적지 않고 web/.env.local 의 NEXT_PUBLIC_KAKAO_MAP_KEY 에서 읽습니다(git 에 올라가지 않음).
// 카카오 JavaScript 키는 원래 브라우저에서 쓰는 공개용 키라 완전히 숨길 수는 없습니다.
// 대신 카카오 개발자 콘솔에 등록한 도메인에서만 작동하므로, 다른 사이트가 가져가 써도 지도가 뜨지 않습니다.

/** 이 프로젝트에서 쓰는 만큼만 적은 카카오 지도 모양(전체 타입 라이브러리를 들이지 않으려고) */
export type KakaoLatLng = { getLat(): number; getLng(): number };
export type KakaoMapInstance = {
  setBounds(bounds: unknown, top?: number, right?: number, bottom?: number, left?: number): void;
  panTo(pos: KakaoLatLng): void;
  relayout(): void;
};
export type KakaoOverlay = { setMap(map: KakaoMapInstance | null): void };
export type KakaoMaps = {
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => { extend(pos: KakaoLatLng): void };
  Map: new (el: HTMLElement, opts: { center: KakaoLatLng; level: number }) => KakaoMapInstance;
  CustomOverlay: new (opts: { position: KakaoLatLng; content: HTMLElement; yAnchor?: number; zIndex?: number; map?: KakaoMapInstance }) => KakaoOverlay;
  Polyline: new (opts: { path: KakaoLatLng[]; strokeWeight: number; strokeColor: string; strokeOpacity: number; strokeStyle: string; map?: KakaoMapInstance }) => KakaoOverlay;
  ZoomControl: new () => unknown;
  ControlPosition: { RIGHT: unknown };
  Roadview: new (el: HTMLElement) => {
    setPanoId(id: number, pos: KakaoLatLng): void;
    setViewpoint(view: { pan: number; tilt: number; zoom: number }): void;
    getPosition(): KakaoLatLng;
    relayout(): void;
  };
  event: { addListener(target: unknown, type: string, handler: () => void): void };
  RoadviewClient: new () => { getNearestPanoId(pos: KakaoLatLng, radius: number, cb: (panoId: number | null) => void): void };
  load(cb: () => void): void;
};

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

export const KAKAO_MAP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

let loading: Promise<KakaoMaps> | null = null;

/** SDK 를 불러와 kakao.maps 를 돌려줍니다. 키가 없거나 도메인이 등록되지 않았으면 실패(화면은 대신 다른 지도를 보여 줌). */
export function loadKakaoMaps(): Promise<KakaoMaps> {
  if (typeof window === "undefined") return Promise.reject(new Error("브라우저에서만 불러올 수 있어요"));
  if (!KAKAO_MAP_KEY) return Promise.reject(new Error("카카오 지도 키가 설정되지 않았어요"));
  if (window.kakao?.maps?.Map) return Promise.resolve(window.kakao.maps);
  if (loading) return loading;

  loading = new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement("script");
    // autoload=false: 스크립트가 도착한 뒤 kakao.maps.load 로 직접 시작해야 Next.js 에서 순서가 꼬이지 않습니다
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_KEY}&autoload=false`;
    script.async = true;
    script.onload = () => {
      const maps = window.kakao?.maps;
      if (!maps) return reject(new Error("카카오 지도를 불러오지 못했어요"));
      maps.load(() => resolve(maps));
    };
    script.onerror = () => reject(new Error("카카오 지도를 불러오지 못했어요(도메인 등록 확인)"));
    document.head.appendChild(script);
  }).catch((err) => {
    loading = null; // 다음에 다시 시도할 수 있게
    throw err;
  });
  return loading;
}
