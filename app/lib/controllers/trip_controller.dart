import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/note_trip.dart';
import 'load_controller.dart';
import 'safe_notifier.dart';

/// ⑤ 양조장 여행 화면의 상태. 질문 세 개(style · companion · season)에 모두 답하면 코스를 추천받습니다.
class TripController extends ChangeNotifier with SafeNotifier {
  TripController({required this.api}) : info = LoadController(api.getNoteTrip);

  final ApiClient api;
  final LoadController<NoteTripInfo> info;

  final Map<String, String> answer = {};

  bool resultLoading = false;
  String? resultError;
  NoteTripResult? result;

  Future<void> load() => info.load();

  void choose(String key, String value) {
    answer[key] = value;
    notifyListeners();
  }

  /// 모든 질문에 답했는지. 다 답해야 [코스 추천받기]가 눌립니다.
  bool get done {
    final questions = info.data?.questions ?? const <TripQuestion>[];
    return questions.isNotEmpty && questions.every((q) => answer.containsKey(q.key));
  }

  String? get season => answer['season'];

  Future<void> submit() async {
    if (!done) return;
    resultLoading = true;
    resultError = null;
    result = null;
    notifyListeners();
    try {
      final value = await api.postNoteTrip(Map.of(answer));
      if (isDisposed) return;
      result = value;
    } on ApiException catch (e) {
      if (isDisposed) return;
      resultError = e.message;
    }
    resultLoading = false;
    notifyListeners();
  }

  @override
  void dispose() {
    info.dispose();
    super.dispose();
  }
}
