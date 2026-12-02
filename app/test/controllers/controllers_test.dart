import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/controllers/load_controller.dart';
import 'package:jeju_hanbakwi/controllers/shops_controller.dart';
import 'package:jeju_hanbakwi/controllers/taste_controller.dart';
import 'package:jeju_hanbakwi/controllers/trip_controller.dart';
import 'package:jeju_hanbakwi/models/note_taste.dart';
import 'package:jeju_hanbakwi/models/note_trip.dart';
import 'package:jeju_hanbakwi/note_rules.dart';
import 'package:jeju_hanbakwi/storage/note_store.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../support.dart';

void main() {
  group('LoadController', () {
    test('불러오면 결과, 실패하면 오류 글', () async {
      final ok = LoadController(FakeServer().client().getNoteHome);
      expect(ok.loading, isTrue);
      await ok.load();
      expect(ok.loading, isFalse);
      expect(ok.data?.title, '제주 술 이야기 노트');

      final bad = LoadController(FakeServer(fail: true).client().getNoteHome);
      await bad.load();
      expect(bad.data, isNull);
      expect(bad.error, '지금은 쓸 수 없어요.');
    });
  });

  group('TasteController', () {
    test('확인한 뒤 값을 바꾸면 "바뀌었어요"', () async {
      final c = TasteController(api: FakeServer().client());
      await c.load();
      expect(c.changed, isFalse);
      await c.check();
      expect(c.result?.drinks.first.name, '오메기술');
      expect(c.changed, isFalse);
      c.setAxis('sweet', 5);
      expect(c.changed, isTrue);
      c.reset();
      expect(c.answer, NoteTasteAnswer.start);
    });

    test('분류의 맛 구조로 맞추기: 맛과 향은 바꾸고 도수는 그대로', () async {
      final c = TasteController(api: FakeServer().client());
      await c.load();
      c.setAxis('abv', 4);
      c.applyCategory(c.info.data!.categories.first);
      expect(c.answer, const NoteTasteAnswer(sweet: 5, sour: 2, body: 2, intensity: 4, abv: 4, aroma: '과일·꽃'));
    });

    test('추천이 실패해도 오류 글만 남는다', () async {
      final server = FakeServer();
      final c = TasteController(api: server.client());
      await c.load();
      server.fail = true;
      await c.check();
      expect(c.result, isNull);
      expect(c.resultError, isNotNull);
      expect(c.resultLoading, isFalse);
    });
  });

  group('TripController', () {
    test('모든 질문에 답해야 추천받기', () async {
      final server = FakeServer();
      final c = TripController(api: server.client());
      await c.load();
      expect(c.done, isFalse);
      await c.submit(); // 다 답하기 전에는 서버를 부르지 않음
      expect(server.requests.where((r) => r.method == 'POST'), isEmpty);
      c.choose('style', '자연');
      c.choose('season', '봄');
      expect(c.done, isTrue);
      await c.submit();
      expect(c.result?.best.title, '오름과 바람 코스');
      expect(c.season, '봄');
    });
  });

  group('ShopsController', () {
    test('지역 · 유형 필터', () async {
      final c = ShopsController(api: FakeServer().client());
      await c.load();
      expect(c.shown, hasLength(2));
      c.setRegion('서부');
      expect(c.shown.single.id, 'saemju');
      c.setType('특산품 판매점');
      expect(c.shown, isEmpty);
    });
  });

  group('NoteStore', () {
    test('성인 확인 답과 저장한 코스를 기기에 남긴다', () async {
      SharedPreferences.setMockInitialValues({});
      final store = await NoteStore.load();
      expect(store.adult, AdultAnswer.unknown);
      store.setAdult(AdultAnswer.no);
      store.saveCourse(const SavedCourse(id: 'oreum', title: '오름', season: '봄'));

      final again = await NoteStore.load(); // 앱을 다시 켠 것처럼
      expect(again.adult, AdultAnswer.no);
      expect(again.savedCourses.single.season, '봄');

      again.setAdult(AdultAnswer.unknown); // 나이 확인 다시 하기
      expect((await NoteStore.load()).adult, AdultAnswer.unknown);
    });

    test('깨진 값은 빈 목록으로', () {
      expect(NoteStore.parseCourses('not json'), isEmpty);
      expect(NoteStore.parseCourses('{"a":1}'), isEmpty);
      expect(NoteStore.parseAdult('maybe'), AdultAnswer.unknown);
    });

    test('같은 코스는 한 번만 저장', () {
      final store = NoteStore.memory();
      store.saveCourse(const SavedCourse(id: 'a', title: 'A'));
      store.saveCourse(const SavedCourse(id: 'a', title: 'A'));
      expect(store.savedCourses, hasLength(1));
      expect(addSavedCourse(store.savedCourses, const SavedCourse(id: 'b', title: 'B')), hasLength(2));
    });
  });
}
