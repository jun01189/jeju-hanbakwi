// 화면에 보여 줄 글자를 만드는 순수 함수. 웹의 web/src/lib/note/pure.ts 와 같은 규칙이라 화면 없이 테스트합니다.
import 'models/note_taste.dart';

/// 기업 확인 전인 값을 화면에 보여 줄 글자
const String pending = '[기업 확인 중]';

String orPending(String? value) => (value == null || value.isEmpty) ? pending : value;

/// 도수 글자. 12 → "12%", 16.5 → "16.5%", 모르면 "도수 미확인"
String abvText(num? abv) {
  if (abv == null) return '도수 미확인';
  final shown = abv == abv.roundToDouble() ? abv.toInt().toString() : abv.toString();
  return '$shown%';
}

/// 더술닷컴 제품 정보의 사실(제조사 · 종류 · 원재료 · 도수)만 이어 붙인 한 줄 소개.
/// 지어낸 맛 표현은 넣지 않습니다(웹 TasteView 의 introduce 와 같음).
String introduceDrink(NoteDrink drink) {
  if (!drink.hasFacts) {
    return '이 술은 더술닷컴에서 같은 이름의 제품을 찾지 못해 제품 정보와 사진을 넣지 않았습니다. 양조장에 확인해 주세요.';
  }
  final main = (drink.ingredients ?? '')
      .split(',')
      .map((x) => x.trim())
      .where((x) => x.isNotEmpty)
      .take(3)
      .join(' · ');
  final maker = drink.maker != null ? '${drink.maker}에서 ' : '';
  final what = drink.kind != null ? drink.kind!.split(',').first.trim() : '술';
  return main.isNotEmpty
      ? '$maker$main 등으로 빚은 ${abvText(drink.abv)}의 $what입니다.'
      : '$maker빚은 ${abvText(drink.abv)}의 $what입니다.';
}

/// 번호를 두 자리로. 1 → "01"
String twoDigits(int n) => n.toString().padLeft(2, '0');
