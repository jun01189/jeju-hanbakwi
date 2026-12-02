// 웹의 web/src/lib/note/pure.test.ts 와 같은 규칙을 앱에서도 확인합니다.
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/config.dart';
import 'package:jeju_hanbakwi/format.dart';
import 'package:jeju_hanbakwi/models/note_place.dart';
import 'package:jeju_hanbakwi/models/note_product.dart';
import 'package:jeju_hanbakwi/models/note_taste.dart';
import 'package:jeju_hanbakwi/models/note_trip.dart';
import 'package:jeju_hanbakwi/note_rules.dart';
import 'package:jeju_hanbakwi/widgets/drink_photo.dart';

import 'support.dart';

void main() {
  group('제품 필터', () {
    final products = [
      NoteProductSummary.fromJson(productJson('yuchae', '꽃술', flower: '유채', situation: ['선물용'])),
      NoteProductSummary.fromJson(productJson('memil', '꽃술', flower: '메밀', situation: ['식사 자리'], story: '신화')),
      NoteProductSummary.fromJson(productJson('badayu', '푸드페어링', situation: ['식사 자리'], story: '사람')),
    ];
    List<String> ids(ProductFilter? f) => filterProducts(products, f).map((p) => p.id).toList();

    test('필터가 없으면 전부', () => expect(ids(null), hasLength(3)));
    test('꽃 · 음식 · 상황 · 이야기', () {
      expect(ids(const ProductFilter('flower', '메밀')), ['memil']);
      expect(ids(const ProductFilter('food', '푸드페어링')), ['badayu']);
      expect(ids(const ProductFilter('situation', '식사 자리')), hasLength(2));
      expect(ids(const ProductFilter('story', '자연')), ['yuchae']);
    });
    test('카드 태그는 빈 값을 뺀다', () => expect(products.first.tags.all, ['유채', '선물용', '자연']));
  });

  group('기업 확인 전 값', () {
    test('값이 없으면 자리표시', () {
      expect(orPending(null), '[기업 확인 중]');
      expect(orPending('16%'), '16%');
    });
    test('맛 다섯 값이 다 있어야 다각형을 그린다', () {
      expect(hasFullTaste({'sweet': null, 'sour': null, 'aroma': null, 'body': null, 'finish': null}), isFalse);
      expect(hasFullTaste({'sweet': 1, 'sour': 2, 'aroma': 3, 'body': 4, 'finish': null}), isFalse);
      expect(hasFullTaste({'sweet': 1, 'sour': 2, 'aroma': 3, 'body': 4, 'finish': 0}), isTrue);
    });
    test('첫 축은 정위쪽', () => expect(radarPoint(0, 5, 50, 100), (100.0, 50.0)));
  });

  group('도수 · 술 소개', () {
    test('도수 글자', () {
      expect(abvText(null), '도수 미확인');
      expect(abvText(12), '12%');
      expect(abvText(16.5), '16.5%');
    });
    test('사실만 이어 붙인 한 줄 소개', () {
      final drink = NoteDrink.fromJson(drinkJson('a', '니모메', 11));
      expect(introduceDrink(drink), '제주샘주에서 백미 · 누룩 · 감귤 진피 등으로 빚은 11%의 약주입니다.');
      final unknown = NoteDrink.fromJson(drinkJson('b', '미확인술', null, photo: false, facts: false));
      expect(introduceDrink(unknown), contains('찾지 못해'));
    });
    test('웹에 저장한 술 사진은 앱 assets 에서, 인터넷 사진은 그대로', () {
      expect(resolvePhoto('/drinks/PR1.jpg'), (true, 'assets/drinks/PR1.jpg'));
      expect(resolvePhoto('https://x/y.jpg'), (false, 'https://x/y.jpg'));
    });
  });

  group('판매처 필터', () {
    final shops = [
      NoteShop.fromJson(shopJson('a', '동부', '양조장 직접 방문')),
      NoteShop.fromJson(shopJson('b', '제주시', '특산품 판매점')),
    ];
    test('지역 · 유형을 함께 거른다', () {
      expect(filterShops(shops, null, null), hasLength(2));
      expect(filterShops(shops, '동부', null).map((s) => s.id), ['a']);
      expect(filterShops(shops, '동부', '특산품 판매점'), isEmpty);
    });
    test('주소가 없으면 이름으로 지도를 찾는다', () => expect(shops.first.mapQuery, '제주 a 판매점'));
    test('지도 검색 주소', () {
      expect(mapSearchUrl(MapProvider.naver, ' 구좌읍 '), 'https://map.naver.com/p/search/${Uri.encodeComponent('구좌읍')}');
      expect(mapSearchUrl(MapProvider.google, '구좌읍'), startsWith('https://www.google.com/maps/search/?api=1&query='));
    });
  });

  group('여행 코스', () {
    final course = NoteCourse.fromJson(courseJson('oreum', '오름과 바람 코스'));

    test('좌표가 있으면 좌표로, 양조장은 구좌읍으로 길을 그린다', () {
      final uri = Uri.parse(courseMapUrl(course));
      expect(uri.host, 'www.google.com');
      expect(uri.queryParameters['origin'], '33.4,126.7');
      expect(uri.queryParameters['destination'], '제주특별자치도 제주시 구좌읍');
    });

    test('공유 주소는 웹 화면 주소에 코스와 계절을 담는다', () {
      final url = courseShareUrl('http://x', 'flowers', '봄');
      expect(Uri.parse(url).path, '/trip');
      expect(Uri.parse(url).queryParameters, {'course': 'flowers', 'season': '봄'});
      expect(courseShareUrl('http://x', 'flowers', null), 'http://x/trip?course=flowers');
    });

    test('같은 코스 · 계절은 한 번만, 새것이 앞에', () {
      final list = addSavedCourse(
        const [SavedCourse(id: 'a', title: 'A', season: '봄'), SavedCourse(id: 'b', title: 'B')],
        const SavedCourse(id: 'a', title: 'A', season: '봄'),
      );
      expect(list.map((c) => c.id), ['a', 'b']);
      expect(addSavedCourse(list, const SavedCourse(id: 'c', title: 'C')).first.id, 'c');
    });

    test('최대 10개까지만 남긴다', () {
      var list = <SavedCourse>[];
      for (var i = 0; i < 12; i++) {
        list = addSavedCourse(list, SavedCourse(id: '$i', title: '$i'));
      }
      expect(list, hasLength(10));
      expect(list.first.id, '11');
    });
  });

  group('서버 주소 고르기', () {
    test('비어 있으면 실행 환경의 로컬 주소', () {
      expect(resolveApiUrl('', isWeb: true), 'http://localhost:8000');
      expect(resolveApiUrl('', isWeb: false), 'http://10.0.2.2:8000');
      expect(resolveWebUrl('', isWeb: true), 'http://localhost:3000');
    });
    test('크롬에서는 에뮬레이터 주소를 localhost 로', () {
      expect(resolveApiUrl('http://10.0.2.2:8000/', isWeb: true), 'http://localhost:8000');
      expect(resolveApiUrl('https://api.example.com/', isWeb: false), 'https://api.example.com');
    });
  });
}
