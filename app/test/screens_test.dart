// 화면 시험: 가짜 서버(FakeServer)를 꽂은 앱을 띄워 웹과 같은 내용이 보이는지, 서버가 꺼져도 죽지 않는지 확인합니다.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/storage/note_store.dart';

import 'support.dart';

Future<NoteStore> pumpApp(WidgetTester tester, {AdultAnswer adult = AdultAnswer.yes, bool fail = false}) async {
  // 휴대폰 세로 화면 크기
  tester.view.physicalSize = const Size(1170, 2532);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final store = NoteStore.memory(adult: adult);
  await tester.pumpWidget(NoteApp(api: FakeServer(fail: fail).client(), store: store));
  await tester.pumpAndSettle();
  return store;
}

/// 아래 탭 누르기
Future<void> goTab(WidgetTester tester, String label) async {
  await tester.tap(find.descendant(of: find.byType(NavigationBar), matching: find.text(label)));
  await tester.pumpAndSettle();
}

/// 보일 때까지 스크롤해서 찾기(지금 보이는 목록 안에서)
Future<void> scrollTo(WidgetTester tester, Finder finder) async {
  await tester.scrollUntilVisible(finder, 300, scrollable: find.byType(Scrollable).hitTestable().first);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('첫 화면: 제목 · 시 구절 · 꽃 달력 · 차례', (tester) async {
    await pumpApp(tester);
    expect(find.text('겨울 동백 붉은 숨,'), findsOneWidget);
    await scrollTo(tester, find.text('제주 사계절 꽃 달력'));
    await scrollTo(tester, find.text('동백'));
    await scrollTo(tester, find.text('노트의 차례'));
    // 안내 띠: 서버가 준 건강 경고
    await scrollTo(tester, find.text('지나친 음주는 건강을 해칩니다.'));
  });

  testWidgets('첫 화면 버튼으로 취향 찾기 탭을 연다', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.text('내 취향의 제주 술 찾기'));
    await tester.pumpAndSettle();
    expect(find.text('나의 맛 구조'), findsOneWidget);
  });

  testWidgets('처음 열면 나이를 묻고, 아니오면 술 정보를 잠근다', (tester) async {
    final store = await pumpApp(tester, adult: AdultAnswer.unknown);
    expect(find.text('만 19세 이상입니까?'), findsOneWidget);
    await tester.tap(find.text('아니오'));
    await tester.pumpAndSettle();
    expect(store.adult, AdultAnswer.no);
    expect(find.text('만 19세 이상입니까?'), findsNothing);

    await goTab(tester, '취향');
    expect(find.text('대신 제주 신화와 꽃, 오름 이야기를 만나 보세요.'), findsOneWidget);
    expect(find.text('나의 맛 구조'), findsNothing);

    // 양조장 이야기는 누구나 볼 수 있음
    await tester.tap(find.text('양조장 이야기').last);
    await tester.pumpAndSettle();
    expect(find.text('① 브랜드 이야기'), findsOneWidget);
  });

  testWidgets('취향 찾기: 확인을 누르면 1순위 술 하나', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '취향');
    expect(find.text('조금 낮게 (12~15%)'), findsOneWidget); // 도수 단계 이름
    await scrollTo(tester, find.text('나의 맛 구조 확인'));
    await tester.tap(find.text('나의 맛 구조 확인'));
    await tester.pumpAndSettle();
    expect(find.text('오메기술'), findsOneWidget);
    expect(find.text('도수 딱 맞음'), findsOneWidget);
    expect(find.textContaining('맛 구조 일치 94%', findRichText: true), findsOneWidget);
  });

  testWidgets('맛 프로필: 목록 → 상세(기업 확인 전 칸은 자리표시)', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '맛 프로필');
    expect(find.text('꽃술 1종'), findsOneWidget);
    await tester.tap(find.text('flower-yuchae'));
    await tester.pumpAndSettle();
    expect(find.text('제품 맛 프로필'), findsOneWidget);
    expect(find.text('16%'), findsOneWidget);
    expect(find.text('기업 제공 값 대기'), findsOneWidget);
    expect(find.text('[기업 확인 중]'), findsWidgets);
  });

  testWidgets('어디서 사나요: 공식 판매처 준비 중 + 참고 구매처 필터', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '판매처');
    expect(find.text('판매처 정보 준비 중'), findsOneWidget);
    await scrollTo(tester, find.widgetWithText(ChoiceChip, '서부'));
    expect(find.text('hanjan 판매점'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, '서부'));
    await tester.pumpAndSettle();
    expect(find.text('hanjan 판매점'), findsNothing);
    expect(find.text('saemju 판매점'), findsOneWidget);
  });

  testWidgets('양조장 여행: 질문에 답하면 코스 추천, 저장하면 저장한 코스에 보인다', (tester) async {
    final store = await pumpApp(tester);
    await goTab(tester, '양조장');
    await tester.tap(find.text('양조장 여행').first);
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(ChoiceChip, '자연'));
    await tester.tap(find.widgetWithText(ChoiceChip, '봄'));
    await tester.pumpAndSettle();
    await scrollTo(tester, find.text('코스 추천받기'));
    await tester.tap(find.text('코스 추천받기'));
    await tester.pumpAndSettle();
    await scrollTo(tester, find.text('오름과 바람 코스'));
    await scrollTo(tester, find.text('코스 저장').first);
    await tester.tap(find.text('코스 저장').first);
    await tester.pumpAndSettle();
    expect(store.savedCourses.single.season, '봄');
    await scrollTo(tester, find.text('저장한 코스'));
  });

  testWidgets('서버가 꺼져 있어도 화면이 죽지 않고 다시 시도 버튼', (tester) async {
    await pumpApp(tester, fail: true);
    // 첫 화면 제목 · 사진은 서버 없이도 보임
    expect(find.text('내 취향의 제주 술 찾기'), findsOneWidget);
    await goTab(tester, '판매처');
    expect(find.text('지금은 쓸 수 없어요.'), findsOneWidget);
    expect(find.text('다시 시도'), findsOneWidget);
    // 안내 띠는 기본 문구로
    await scrollTo(tester, find.text('지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요.'));
  });
}
