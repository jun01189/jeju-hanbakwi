// 서버 JSON 을 읽을 때 반복되는 일을 줄이는 작은 도우미들.
// 값이 빠졌거나 모양이 달라도 앱이 죽지 않게, 없으면 빈 값(또는 null)으로 둡니다.

typedef Json = Map<String, dynamic>;

/// 글자. 없으면 빈 글자.
String str(Object? value) => value is String ? value : (value == null ? '' : '$value');

/// 글자 또는 null. "아직 기업 확인 전"처럼 비어 있는 칸을 구분할 때 씁니다.
String? strOrNull(Object? value) => value is String && value.isNotEmpty ? value : null;

/// 숫자 또는 null.
num? numOrNull(Object? value) => value is num ? value : null;

/// 글자 목록. 없으면 빈 목록.
List<String> strList(Object? value) => value is List ? value.map(str).toList() : const [];

/// 객체(Map). 없으면 빈 객체.
Json obj(Object? value) => value is Map ? Map<String, dynamic>.from(value) : <String, dynamic>{};

/// 객체 목록을 [fromJson] 으로 바꿉니다. 없으면 빈 목록.
List<T> objList<T>(Object? value, T Function(Json json) fromJson) =>
    value is List ? value.whereType<Map>().map((e) => fromJson(Map<String, dynamic>.from(e))).toList() : <T>[];

/// 이름표와 내용 한 쌍. (기업 정보의 "기업명: …", 브랜드 이름 "탐라: 제주의 옛 이름" 처럼 자주 나오는 모양)
class LabeledText {
  const LabeledText(this.label, this.text);
  final String label;
  final String text;
}

/// 출처 이름과 주소. 주소가 없으면 이름만 보여 줍니다.
class NoteSource {
  const NoteSource({required this.label, this.url});
  final String label;
  final String? url;

  factory NoteSource.fromJson(Json json) => NoteSource(label: str(json['label']), url: strOrNull(json['url']));
}
