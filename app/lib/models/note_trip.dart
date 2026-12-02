// ⑤ 양조장 여행(GET/POST /note/trip, GET /note/courses/{id}) 응답 모양.
import 'json.dart';

/// 여행 취향 질문 하나. 예) key: season, options: 봄 · 여름 · 가을 · 겨울
class TripQuestion {
  const TripQuestion({required this.key, required this.question, required this.options});
  final String key; // style · companion · season
  final String question;
  final List<LabeledText> options; // label = 보내는 값(value), text = 보이는 글(label)

  factory TripQuestion.fromJson(Json json) => TripQuestion(
    key: str(json['key']),
    question: str(json['question']),
    options: objList(json['options'], (j) => LabeledText(str(j['value']), str(j['label']))),
  );
}

class NoteTripInfo {
  const NoteTripInfo({required this.questions, required this.notice, required this.source});
  final List<TripQuestion> questions;
  final String notice;
  final NoteSource source;

  factory NoteTripInfo.fromJson(Json json) => NoteTripInfo(
    questions: objList(json['questions'], TripQuestion.fromJson),
    notice: str(json['notice']),
    source: NoteSource.fromJson(obj(json['source'])),
  );
}

/// 정류장 하나. 서버가 DB 관광지와 이름이 맞으면 사진 · 좌표를 붙여 줍니다(없으면 null).
class CourseStop {
  const CourseStop({required this.name, required this.note, this.imageUrl, this.imageCredit, this.lat, this.lng});
  final String name;
  final String note;
  final String? imageUrl;
  final String? imageCredit;
  final num? lat;
  final num? lng;

  factory CourseStop.fromJson(Json json) {
    final spot = json['spot'] is Map ? obj(json['spot']) : null;
    return CourseStop(
      name: str(json['name']),
      note: str(json['note']),
      imageUrl: strOrNull(spot?['image_url']),
      imageCredit: strOrNull(spot?['image_credit']),
      lat: numOrNull(spot?['lat']),
      lng: numOrNull(spot?['lng']),
    );
  }
}

class NoteCourse {
  const NoteCourse({
    required this.id,
    required this.title,
    required this.ip,
    required this.poem,
    required this.jejuWord,
    required this.products,
    required this.duration,
    required this.stops,
  });
  final String id;
  final String title;
  final String ip; // 코스에 담긴 제주 이야기(오름 · 신화 …)
  final String poem;
  final LabeledText jejuWord; // 제주어 한 마디와 뜻
  final String products; // 연결 제품
  final String duration;
  final List<CourseStop> stops;

  factory NoteCourse.fromJson(Json json) {
    final word = obj(json['jeju_word']);
    return NoteCourse(
      id: str(json['id']),
      title: str(json['title']),
      ip: str(json['ip']),
      poem: str(json['poem']),
      jejuWord: LabeledText(str(word['word']), str(word['meaning'])),
      products: str(json['products']),
      duration: str(json['duration']),
      stops: objList(json['stops'], CourseStop.fromJson),
    );
  }
}

class NoteTripResult {
  const NoteTripResult({required this.best, required this.others, required this.tip});
  final NoteCourse best;
  final List<NoteCourse> others;
  final String tip;

  factory NoteTripResult.fromJson(Json json) => NoteTripResult(
    best: NoteCourse.fromJson(obj(json['best'])),
    others: objList(json['others'], NoteCourse.fromJson),
    tip: str(json['tip']),
  );
}

/// 기기에 저장한 코스(웹의 SavedCourse). 같은 코스라도 계절이 다르면 따로 저장합니다.
class SavedCourse {
  const SavedCourse({required this.id, required this.title, this.season});
  final String id;
  final String title;
  final String? season;

  Json toJson() => {'id': id, 'title': title, 'season': ?season};

  factory SavedCourse.fromJson(Json json) =>
      SavedCourse(id: str(json['id']), title: str(json['title']), season: strOrNull(json['season']));
}
