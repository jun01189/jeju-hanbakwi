import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/note_place.dart';
import '../note_rules.dart';
import 'load_controller.dart';
import 'safe_notifier.dart';

/// ③ 어디서 사나요 화면의 상태: 판매처 자료 + 지역 · 유형 필터.
class ShopsController extends ChangeNotifier with SafeNotifier {
  ShopsController({required ApiClient api}) : shops = LoadController(api.getNoteShops) {
    // 자료가 도착하면 화면도 다시 그리도록 안쪽 알림을 이어 줍니다.
    shops.addListener(notifyListeners);
  }

  final LoadController<NoteShops> shops;
  String? region;
  String? type;

  Future<void> load() => shops.load();

  void setRegion(String? value) {
    region = value;
    notifyListeners();
  }

  void setType(String? value) {
    type = value;
    notifyListeners();
  }

  /// 지금 필터로 거른 참고 구매처
  List<NoteShop> get shown => filterShops(shops.data?.reference ?? const [], region, type);

  @override
  void dispose() {
    shops.removeListener(notifyListeners);
    shops.dispose();
    super.dispose();
  }
}
