import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/note_product.dart';
import '../models/note_taste.dart';
import '../note_rules.dart';
import 'load_controller.dart';
import 'safe_notifier.dart';

/// ① 취향으로 찾기 화면의 상태.
/// 슬라이더로 고르는 [answer] 와, [확인]을 누른 순간의 값 [checked] 를 따로 둡니다.
/// 추천 규칙은 서버(POST /note/taste)가 지킵니다: 맛 구조가 가까운 분류 → 향의 결 → 그 분류 안에서 도수가 가까운 순.
class TasteController extends ChangeNotifier with SafeNotifier {
  TasteController({required this.api})
    : info = LoadController(api.getNoteTaste),
      products = LoadController(api.getNoteProducts);

  final ApiClient api;

  /// 화면을 그리는 데 필요한 축 · 도수 단계 · 분류 8가지
  final LoadController<NoteTasteInfo> info;

  /// 아래 "탐라아라길 제품 둘러보기" 목록
  final LoadController<List<NoteProductSummary>> products;

  NoteTasteAnswer answer = NoteTasteAnswer.start;
  NoteTasteAnswer? checked;
  ProductFilter? filter;

  // 결과 불러오기 상태
  bool resultLoading = false;
  String? resultError;
  NoteTasteResult? result;
  int _request = 0;

  /// 확인한 뒤 슬라이더를 또 움직였는지("값이 바뀌었어요. 다시 확인해 보세요.")
  bool get changed => checked != null && checked != answer;

  Future<void> load() => Future.wait([info.load(), products.load()]);

  void setAxis(String key, int value) {
    answer = answer.withAxis(key, value);
    notifyListeners();
  }

  void setAroma(String value) {
    answer = answer.withAroma(value);
    notifyListeners();
  }

  void reset() {
    answer = NoteTasteAnswer.start;
    notifyListeners();
  }

  /// 분류 카드의 "이 맛 구조로 맞추기": 그 분류의 맛 구조와 향의 결로 슬라이더를 옮깁니다(도수는 그대로).
  void applyCategory(TasteCategory category) {
    final profile = category.profile;
    if (profile == null) return;
    var next = answer;
    for (final entry in profile.entries) {
      next = next.withAxis(entry.key, entry.value);
    }
    answer = next.withAroma(category.aroma ?? '상관없음');
    notifyListeners();
  }

  void setFilter(ProductFilter? value) {
    filter = value;
    notifyListeners();
  }

  /// [나의 맛 구조 확인] — 지금 값으로 추천을 받습니다.
  Future<void> check() async {
    final sent = answer;
    final request = ++_request;
    checked = sent;
    resultLoading = true;
    resultError = null;
    result = null;
    notifyListeners();
    try {
      final value = await api.postNoteTaste(sent);
      if (isDisposed || request != _request) return;
      result = value;
    } on ApiException catch (e) {
      if (isDisposed || request != _request) return;
      resultError = e.message;
    }
    resultLoading = false;
    notifyListeners();
  }

  @override
  void dispose() {
    info.dispose();
    products.dispose();
    super.dispose();
  }
}
