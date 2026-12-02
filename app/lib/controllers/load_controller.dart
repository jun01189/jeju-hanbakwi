import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import 'safe_notifier.dart';

/// 서버에서 값 하나를 불러오는 상태(불러오는 중 · 결과 · 오류)를 맡습니다. 웹의 hooks/useApi.ts 와 같은 역할.
/// 화면마다 비슷한 컨트롤러를 새로 만들지 않도록 "무엇을 부를지"([_load])만 받아서 씁니다.
///
/// 예) `LoadController(() => api.getNoteShops())..load()`
class LoadController<T> extends ChangeNotifier with SafeNotifier {
  LoadController(this._load);

  final Future<T> Function() _load;

  bool loading = true;
  String? error;
  T? data;

  // 다시 부르는 동안 앞 요청이 늦게 도착하면 버리려고 몇 번째 요청인지 셉니다.
  int _request = 0;

  Future<void> load() async {
    final request = ++_request;
    loading = true;
    error = null;
    notifyListeners();
    try {
      final value = await _load();
      if (isDisposed || request != _request) return;
      data = value;
    } on ApiException catch (e) {
      if (isDisposed || request != _request) return;
      data = null;
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }
}
