// 첫 화면에 쓰는 제주 풍경 사진(웹의 web/src/lib/note/photos.ts).
// CC BY-SA 는 저작자 · 라이선스 · 원본 링크를 함께 보여 줘야 하므로 credit 을 화면에 꼭 표시합니다.

class LandscapePhoto {
  const LandscapePhoto({required this.alt, required this.url, required this.credit, required this.source});
  final String alt;
  final String url;
  final String credit;
  final String source;
}

/// 첫 화면 사진. 웹의 web/public/hero 와 같은 파일을 앱에 넣어 두었습니다(assets/hero).
const heroAsset = 'assets/hero/jeju-brewery.webp';
const heroAlt = '제주 바다와 한라산을 배경으로 놓인 막걸리 · 맑은 술 병과 잔, 귤';

/// 풍경 띠 사진(위키미디어 공용). 휴대폰 화면에 맞춰 1280px 크기를 불러옵니다.
const bandPhoto = LandscapePhoto(
  alt: '하늘에서 내려다본 성산일출봉과 제주 동쪽 바다',
  url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Seongsan_Ilchulbong_from_the_air.jpg/1280px-Seongsan_Ilchulbong_from_the_air.jpg',
  credit: 'Korea.net / Korean Culture and Information Service · CC BY-SA 2.0 · Wikimedia Commons',
  source: 'https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg',
);
