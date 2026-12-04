/// 서비스 이름과 화면 문구. 웹의 `web/src/lib/brand.ts` 와 같게 맞춥니다. 브랜드를 바꾸려면 여기만 고치세요.
class Brand {
  static const String name = '제주 술 이야기 노트';
  static const String tagline = '제주 이야기로 읽는 전통주';
  static const String description = '제주의 꽃과 신화, 바다 이야기로 전통주를 알고 · 찾고 · 경험하는 학습용 앱입니다.';
  static const String englishName = 'Jeju Sool Note';

  /// 첫 화면에 보이는 만든 사람 이름
  static const String author = '임명준';

  /// 서버에 닿지 못해도 빠지면 안 되는 안내(웹 SiteFooter 의 FALLBACK 과 같음).
  static const String learning = '학습용 결과물(공식 안내 아님)';
  static const String health = '지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요.';
  static const String adult = '술 정보는 만 19세 이상 성인을 위한 안내입니다.';
}

/// 기획안 6-1 사이트 구조의 다섯 메뉴(웹의 NOTE_MENU). [adultOnly] 면 성인 확인에 '아니오'일 때 잠급니다.
class NoteMenu {
  const NoteMenu(this.label, this.note, {required this.adultOnly});
  final String label;
  final String note; // 첫 화면 "노트의 차례"에 붙는 한 줄 설명
  final bool adultOnly;

  static const taste = NoteMenu('취향으로 찾기', '맛 구조와 도수로 고르는 나의 제주 술 한 가지', adultOnly: true);
  static const products = NoteMenu('맛 프로필', '꽃술 3종과 푸드페어링 4종의 테이스팅 노트', adultOnly: true);
  static const where = NoteMenu('어디서 사나요', '판매처 · 선물 꾸러미 · 구매 안내', adultOnly: true);
  static const brewery = NoteMenu('양조장 이야기', '탐라와 아락, 고려에서 이어진 증류주의 길', adultOnly: false);
  static const trip = NoteMenu('양조장 여행', '오름과 바다, 신화를 지나는 양조장 여행 코스', adultOnly: false);

  static const all = [taste, products, where, brewery, trip];
}
