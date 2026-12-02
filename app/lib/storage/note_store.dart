// 기기에만 남기는 두 가지: 성인 확인 답, 저장한 여행 코스. (웹은 브라우저 localStorage, 앱은 shared_preferences)
// 저장소를 못 쓰는 환경에서도 앱이 죽지 않도록 읽기 · 쓰기를 try 로 감쌉니다. 그때는 이번 실행 동안만 기억합니다.
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/json.dart';
import '../models/note_trip.dart';
import '../note_rules.dart';

/// 성인 확인 답. 아직 답하지 않았으면 [unknown].
enum AdultAnswer { unknown, yes, no }

class NoteStore extends ChangeNotifier {
  NoteStore._(this._prefs, this._adult, this._courses);

  // 웹과 같은 키 이름(jeju-note-…)을 씁니다.
  static const adultKey = 'jeju-note-adult';
  static const coursesKey = 'jeju-note-courses';

  final SharedPreferences? _prefs;
  AdultAnswer _adult;
  List<SavedCourse> _courses;

  AdultAnswer get adult => _adult;
  List<SavedCourse> get savedCourses => List.unmodifiable(_courses);

  /// 기기 저장소에서 값을 꺼내 만듭니다. 저장소를 열지 못하면 빈 값으로 시작합니다.
  static Future<NoteStore> load() async {
    SharedPreferences? prefs;
    try {
      prefs = await SharedPreferences.getInstance();
    } catch (_) {
      prefs = null;
    }
    return NoteStore._(prefs, parseAdult(prefs?.getString(adultKey)), parseCourses(prefs?.getString(coursesKey)));
  }

  /// 저장소 없이 메모리에만 두는 것(테스트용).
  factory NoteStore.memory({AdultAnswer adult = AdultAnswer.unknown, List<SavedCourse> courses = const []}) =>
      NoteStore._(null, adult, [...courses]);

  /// 성인 확인 답을 바꿉니다. [AdultAnswer.unknown] 이면 "나이 확인 다시 하기".
  void setAdult(AdultAnswer answer) {
    _adult = answer;
    _write(adultKey, answer == AdultAnswer.unknown ? null : answer.name);
    notifyListeners();
  }

  void saveCourse(SavedCourse course) {
    _courses = addSavedCourse(_courses, course);
    _write(coursesKey, jsonEncode(_courses.map((c) => c.toJson()).toList()));
    notifyListeners();
  }

  void _write(String key, String? value) {
    final prefs = _prefs;
    if (prefs == null) return;
    // 저장하지 못해도 이번 실행에서는 계속 진행합니다(기다리지 않음).
    (value == null ? prefs.remove(key) : prefs.setString(key, value)).catchError((_) => false);
  }

  static AdultAnswer parseAdult(String? raw) => switch (raw) {
    'yes' => AdultAnswer.yes,
    'no' => AdultAnswer.no,
    _ => AdultAnswer.unknown,
  };

  static List<SavedCourse> parseCourses(String? raw) {
    if (raw == null) return [];
    try {
      final value = jsonDecode(raw);
      return value is List ? objList(value, SavedCourse.fromJson) : [];
    } catch (_) {
      return [];
    }
  }
}
