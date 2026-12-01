// 메인 화면에 쓰는 제주 풍경 사진. 모두 위키미디어 공용의 공개 라이선스 사진입니다.
// CC BY-SA 는 저작자 · 라이선스 · 원본 링크를 함께 보여 줘야 하므로 credit 을 화면에 꼭 표시합니다.
// 사진은 위키미디어의 표준 크기(1280 · 1920 · 3840px)로 불러와 화면 크기에 맞는 것을 브라우저가 고릅니다.

export type LandscapePhoto = {
  alt: string;
  base: string; // 크기만 바꿔 끼우는 위키미디어 썸네일 주소의 앞부분
  file: string;
  credit: string;
  source: string;
};

const thumb = (photo: LandscapePhoto, width: number) => `${photo.base}/${width}px-${photo.file}`;

/** 화면 너비에 맞춰 고를 수 있게 1280 · 1920 · 3840px 를 함께 줍니다 */
export function photoSrcSet(photo: LandscapePhoto) {
  return {
    src: thumb(photo, 1920),
    srcSet: [1280, 1920, 3840].map((w) => `${thumb(photo, w)} ${w}w`).join(", "),
  };
}

export const HERO_PHOTO: LandscapePhoto = {
  alt: "푸른 저녁, 수국 너머로 보이는 성산일출봉",
  base: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Hydrangea_macrophylla_in_front_of_Seongsan_Ilchulbong_volcano_at_blue_hour_in_Jeju_Island_South_Korea.jpg",
  file: "Hydrangea_macrophylla_in_front_of_Seongsan_Ilchulbong_volcano_at_blue_hour_in_Jeju_Island_South_Korea.jpg",
  credit: "Basile Morin · CC BY-SA 4.0 · Wikimedia Commons",
  source:
    "https://commons.wikimedia.org/wiki/File:Hydrangea_macrophylla_in_front_of_Seongsan_Ilchulbong_volcano_at_blue_hour_in_Jeju_Island_South_Korea.jpg",
};

export const BAND_PHOTO: LandscapePhoto = {
  alt: "하늘에서 내려다본 성산일출봉과 제주 동쪽 바다",
  base: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Seongsan_Ilchulbong_from_the_air.jpg",
  file: "Seongsan_Ilchulbong_from_the_air.jpg",
  credit: "Korea.net / Korean Culture and Information Service · CC BY-SA 2.0 · Wikimedia Commons",
  source: "https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg",
};
