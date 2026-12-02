// 「제주 술 이야기 노트」의 거르기 · 계산 · 주소 만들기 규칙. 웹의 web/src/lib/note/pure.ts · sool/maps.ts 와 같습니다.
// 위젯이 없는 순수 함수라서 test/note_rules_test.dart 에서 화면 없이 확인합니다.
import 'dart:math' as math;

import 'models/note_place.dart';
import 'models/note_product.dart';
import 'models/note_trip.dart';

// ── ① 제품 필터 ──

/// 고른 필터 하나. null 이면 "전체".
class ProductFilter {
  const ProductFilter(this.axis, this.value);
  final String axis; // flower · food · situation · story
  final String value;

  @override
  bool operator ==(Object other) => other is ProductFilter && other.axis == axis && other.value == value;

  @override
  int get hashCode => Object.hash(axis, value);
}

/// 꽃 / 음식(푸드페어링) / 상황 / 이야기 태그로 제품을 거릅니다. 필터가 없으면 전부.
List<NoteProductSummary> filterProducts(List<NoteProductSummary> products, ProductFilter? filter) {
  if (filter == null) return products;
  return products.where((p) {
    switch (filter.axis) {
      case 'flower':
        return p.tags.flower == filter.value;
      case 'food':
        return p.series == '푸드페어링';
      case 'situation':
        return p.tags.situation.contains(filter.value);
      case 'story':
        return p.tags.story == filter.value;
      default:
        return true;
    }
  }).toList();
}

// ── ② 맛 프로필 레이더 차트 ──

/// 다섯 축(위에서 시계 방향). 값은 0~5.
const List<(String, String)> tasteAxes = [
  ('sweet', '단맛'),
  ('sour', '산미'),
  ('aroma', '향 강도'),
  ('body', '바디감'),
  ('finish', '여운'),
];

/// 축 [index] 방향으로 반지름 [r] 인 점. 0~5 값을 r 로 바꿔 넣으면 다각형 꼭짓점이 됩니다.
(double, double) radarPoint(int index, int count, double r, double center) {
  final angle = -math.pi / 2 + (index * 2 * math.pi) / count;
  double round1(double v) => (v * 10).round() / 10;
  return (round1(center + r * math.cos(angle)), round1(center + r * math.sin(angle)));
}

/// 다섯 값이 모두 있어야 다각형을 그립니다(일부만 있으면 모양이 틀리게 보이므로 그리지 않음).
bool hasFullTaste(Map<String, num?> taste) => tasteAxes.every((axis) => taste[axis.$1] != null);

// ── ③ 판매처 필터 ──

List<NoteShop> filterShops(List<NoteShop> shops, String? region, String? type) =>
    shops.where((s) => (region == null || s.region == region) && (type == null || s.type == type)).toList();

// ── 지도 주소 ── 키가 필요 없는 공개 검색 주소만 씁니다. 앱은 지도를 끼워 넣지 않고 지도 앱(또는 브라우저)으로 엽니다.

enum MapProvider { naver, kakao, google }

const Map<MapProvider, String> mapProviderLabels = {
  MapProvider.naver: '네이버 지도',
  MapProvider.kakao: '카카오맵',
  MapProvider.google: '구글 지도',
};

/// 검색어로 각 지도 서비스의 검색 결과 주소를 만듭니다.
String mapSearchUrl(MapProvider provider, String query) {
  final q = Uri.encodeComponent(query.trim());
  return switch (provider) {
    MapProvider.naver => 'https://map.naver.com/p/search/$q',
    MapProvider.kakao => 'https://map.kakao.com/?q=$q',
    MapProvider.google => 'https://www.google.com/maps/search/?api=1&query=$q',
  };
}

// ── ⑤ 여행 코스 ──

/// 정류장 순서대로 길을 보여 주는 구글 지도 길찾기 주소. DB 좌표가 있으면 좌표, 양조장은 구좌읍, 나머지는 이름으로.
String courseMapUrl(NoteCourse course, {String breweryQuery = '제주특별자치도 제주시 구좌읍'}) {
  final points = course.stops.map((stop) {
    if (stop.lat != null && stop.lng != null) return '${stop.lat},${stop.lng}';
    if (stop.name.contains('양조장')) return breweryQuery;
    return '제주 ${stop.name}';
  }).toList();
  if (points.isEmpty) return mapSearchUrl(MapProvider.google, '제주');
  final params = <String, String>{
    'api': '1',
    'origin': points.first,
    'destination': points.last,
    if (points.length > 2) 'waypoints': points.sublist(1, points.length - 1).join('|'),
  };
  return Uri.https('www.google.com', '/maps/dir/', params).toString();
}

/// 공유용 주소. 받는 사람이 앱이 없어도 열 수 있게 웹 화면 주소로 만듭니다(같은 코스 · 같은 계절).
String courseShareUrl(String webOrigin, String courseId, String? season) {
  final params = {'course': courseId, 'season': ?season};
  return '$webOrigin/trip?${Uri(queryParameters: params).query}';
}

/// 같은 코스 · 계절은 한 번만 저장하고, 새로 저장한 것을 맨 앞에 둡니다(최대 10개).
List<SavedCourse> addSavedCourse(List<SavedCourse> list, SavedCourse item) {
  final rest = list.where((c) => !(c.id == item.id && c.season == item.season));
  return [item, ...rest].take(10).toList();
}
