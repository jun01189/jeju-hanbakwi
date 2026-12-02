import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/models/note_taste.dart';

import 'support.dart';

void main() {
  group('응답 읽기', () {
    final server = FakeServer();
    final api = server.client();

    test('첫 화면: 시 구절 · 꽃 · 안내', () async {
      final home = await api.getNoteHome();
      expect(home.title, '제주 술 이야기 노트');
      expect(home.poem, hasLength(2));
      expect(home.flowers.single.name, '동백');
      expect(home.notice.brandUse, '과제용으로만 사용');
    });

    test('제품 상세: 기업 확인 전 칸은 null', () async {
      final p = await api.getNoteProduct('flower-yuchae');
      expect(p.summary.series, '꽃술');
      expect(p.abv, '16%');
      expect(p.kind, isNull);
      expect(p.taste.keys, containsAll(['sweet', 'finish']));
      expect(p.taste['sweet'], isNull);
    });

    test('취향 찾기 자료: 맛 정보가 없는 분류는 profile 이 null', () async {
      final info = await api.getNoteTaste();
      expect(info.axes.map((a) => a.key), ['sweet', 'sour', 'body', 'intensity']);
      expect(info.abvLabel(2), '조금 낮게 (12~15%)');
      expect(info.categories.first.profile, {'sweet': 5, 'sour': 2, 'body': 2, 'intensity': 4});
      expect(info.categories.last.profile, isNull);
      expect(info.categories.last.drinks.single.photo, isNull);
    });

    test('판매처 · 양조장 · 여행', () async {
      final shops = await api.getNoteShops();
      expect(shops.official, isEmpty);
      expect(shops.giftItems, isNull);
      expect(shops.reference.last.address, contains('애월읍'));

      final brewery = await api.getNoteBrewery();
      expect(brewery.nameStory.map((w) => w.label), ['탐라', '아락']);
      expect(brewery.visit.first, ('운영 여부', null));

      final trip = await api.getNoteTrip();
      expect(trip.questions.map((q) => q.key), ['style', 'season']);
      expect(trip.source.url, 'https://www.visitjeju.net');
    });
  });

  group('요청 보내기', () {
    test('취향 찾기: 답을 JSON 본문으로 보내고 1순위 술을 읽는다', () async {
      final server = FakeServer();
      final result = await server.client().postNoteTaste(const NoteTasteAnswer(sweet: 1, abv: 2));
      final sent = server.requests.single;
      expect(sent.method, 'POST');
      expect(jsonDecode(sent.body), {'sweet': 1, 'sour': 2, 'body': 3, 'intensity': 3, 'abv': 2, 'aroma': '상관없음'});
      expect(result.categoryMatch, 94);
      expect(result.drinks.first.abvFit, '도수 딱 맞음');
    });

    test('코스 다시 열기: 계절이 있으면 쿼리로', () async {
      final server = FakeServer();
      final course = await server.client().getNoteCourse('oreum', season: '봄');
      expect(server.requests.single.url.queryParameters, {'season': '봄'});
      expect(course.stops.first.lat, 33.4);
      expect(course.stops.last.lat, isNull);
    });
  });

  group('오류', () {
    test('서버 오류는 detail 을 한국어 메시지로', () async {
      final api = FakeServer(fail: true).client();
      await expectLater(
        api.getNoteHome(),
        throwsA(isA<ApiException>().having((e) => e.message, 'message', '지금은 쓸 수 없어요.').having((e) => e.statusCode, 'status', 503)),
      );
    });

    test('없는 제품은 404', () async {
      await expectLater(
        FakeServer().client().getNoteProduct('nope'),
        throwsA(isA<ApiException>().having((e) => e.statusCode, 'status', 404)),
      );
    });

    test('서버에 닿지 못하면 연결 안내', () async {
      final api = ApiClient(baseUrl: 'http://127.0.0.1:1');
      await expectLater(api.getNoteHome(), throwsA(isA<ApiException>().having((e) => e.statusCode, 'status', isNull)));
    });
  });
}
