import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'controllers/load_controller.dart';
import 'models/note_home.dart';
import 'storage/note_store.dart';

/// 아래 탭 순서. 첫 화면의 버튼이 "취향으로 찾기 탭으로" 처럼 탭을 옮길 때 씁니다.
enum NoteTab { home, taste, products, where, brewery }

/// 탭 이동을 맡는 작은 컨트롤러.
/// [breweryTrip] 이 true 면 양조장 탭 안에서 "양조장 여행"을, false 면 "양조장 이야기"를 엽니다.
/// null 이면(아래 탭을 직접 누른 경우) 보던 쪽을 그대로 둡니다.
class ShellController extends ChangeNotifier {
  NoteTab tab = NoteTab.home;
  bool? breweryTrip;

  void go(NoteTab next, {bool? trip}) {
    tab = next;
    breweryTrip = trip;
    notifyListeners();
  }
}

/// 화면 어디서든 api · 기기 저장소 · 탭 컨트롤러를 꺼내 쓰게 해 주는 통로.
/// (provider 같은 패키지 없이 Flutter 기본 InheritedWidget 만 씁니다.)
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.api,
    required this.store,
    required this.shell,
    required this.home,
    required super.child,
  });

  final ApiClient api;
  final NoteStore store; // 성인 확인 답 · 저장한 코스
  final ShellController shell;

  /// GET /note — 첫 화면의 시 · 꽃 달력과, 모든 화면 아래 안내 띠의 문구. 앱을 켤 때 한 번 불러옵니다.
  final LoadController<NoteHome> home;

  static AppScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope 가 위젯 트리에 없어요.');
    return scope!;
  }

  // 안에 든 객체들은 바뀌지 않으므로 다시 그릴 필요가 없습니다(바뀌는 값은 각자 ListenableBuilder 로 듣습니다).
  @override
  bool updateShouldNotify(AppScope oldWidget) => false;
}
