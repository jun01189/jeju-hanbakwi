import 'json.dart';

/// 모든 화면 아래에 붙는 안내(학습용 · 건강 · 출처 · 브랜드 사용 · 성인).
class NoteNotice {
  const NoteNotice({
    required this.learning,
    required this.health,
    required this.source,
    required this.brandUse,
    required this.adult,
  });
  final String learning;
  final String health;
  final String source;
  final String brandUse;
  final String adult;

  factory NoteNotice.fromJson(Json json) => NoteNotice(
    learning: str(json['learning']),
    health: str(json['health']),
    source: str(json['source']),
    brandUse: str(json['brand_use']),
    adult: str(json['adult']),
  );
}

/// 사계절 꽃 달력의 꽃 한 송이.
class NoteFlower {
  const NoteFlower({required this.id, required this.name, required this.season, required this.story});
  final String id;
  final String name;
  final String season;
  final String story;

  factory NoteFlower.fromJson(Json json) =>
      NoteFlower(id: str(json['id']), name: str(json['name']), season: str(json['season']), story: str(json['story']));
}

/// GET /note — 첫 화면의 시 구절 · 꽃 달력 · 안내.
class NoteHome {
  const NoteHome({required this.notice, required this.title, required this.poem, required this.flowers});
  final NoteNotice notice;
  final String title;
  final List<String> poem;
  final List<NoteFlower> flowers;

  factory NoteHome.fromJson(Json json) {
    final hero = obj(json['hero']);
    return NoteHome(
      notice: NoteNotice.fromJson(obj(json['notice'])),
      title: str(hero['title']),
      poem: strList(hero['poem']),
      flowers: objList(json['flowers'], NoteFlower.fromJson),
    );
  }
}
