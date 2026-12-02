import 'json.dart';

/// 제품 태그: 꽃 · 계절 · 상황 · 이야기.
class ProductTags {
  const ProductTags({this.flower, this.season, this.situation = const [], this.story = ''});
  final String? flower;
  final String? season;
  final List<String> situation;
  final String story;

  /// 카드에 늘어놓을 태그(빈 것은 뺌)
  List<String> get all => [?flower, ?season, ...situation, if (story.isNotEmpty) story];

  factory ProductTags.fromJson(Json json) => ProductTags(
    flower: strOrNull(json['flower']),
    season: strOrNull(json['season']),
    situation: strList(json['situation']),
    story: str(json['story']),
  );
}

/// GET /note/products 의 한 줄. 이름 · 한 줄 시 · 태그.
class NoteProductSummary {
  const NoteProductSummary({
    required this.id,
    required this.series,
    required this.name,
    required this.tags,
    required this.poem,
    required this.headline,
  });
  final String id;
  final String series; // "꽃술" | "푸드페어링"
  final String name;
  final ProductTags tags;
  final String poem;
  final String headline;

  factory NoteProductSummary.fromJson(Json json) => NoteProductSummary(
    id: str(json['id']),
    series: str(json['series']),
    name: str(json['name']),
    tags: ProductTags.fromJson(obj(json['tags'])),
    poem: str(json['poem']),
    headline: str(json['headline']),
  );
}

/// GET /note/products/{id} — 제품 1종의 상세 맛 프로필(기획안 2장의 ①~⑧).
/// 기업이 아직 확인하지 않은 칸은 null 로 옵니다. 앱은 값을 짐작해 채우지 않고 "[기업 확인 중]"으로 보여 줍니다.
class NoteProductDetail {
  const NoteProductDetail({
    required this.summary,
    required this.story,
    this.kind,
    this.abv,
    this.ingredients,
    this.origin,
    this.volume,
    required this.taste,
    this.noteFirst,
    this.notePalate,
    this.noteFinish,
    this.pairing,
    this.temperature,
    this.glass,
    this.storage,
    this.checkedAt,
  });
  final NoteProductSummary summary;
  final String story;
  final String? kind;
  final String? abv;
  final String? ingredients;
  final String? origin;
  final String? volume;

  /// 맛 다섯 축(sweet · sour · aroma · body · finish) 0~5. 값이 없으면 null.
  final Map<String, num?> taste;
  final String? noteFirst;
  final String? notePalate;
  final String? noteFinish;
  final String? pairing;
  final String? temperature;
  final String? glass;
  final String? storage;
  final String? checkedAt;

  factory NoteProductDetail.fromJson(Json json) {
    final taste = obj(json['taste']);
    final notes = obj(json['notes']);
    final serving = obj(json['serving']);
    return NoteProductDetail(
      summary: NoteProductSummary.fromJson(json),
      story: str(json['story']),
      kind: strOrNull(json['kind']),
      abv: strOrNull(json['abv']),
      ingredients: strOrNull(json['ingredients']),
      origin: strOrNull(json['origin']),
      volume: strOrNull(json['volume']),
      taste: {for (final e in taste.entries) e.key: numOrNull(e.value)},
      noteFirst: strOrNull(notes['first']),
      notePalate: strOrNull(notes['palate']),
      noteFinish: strOrNull(notes['finish']),
      pairing: strOrNull(json['pairing']),
      temperature: strOrNull(serving['temperature']),
      glass: strOrNull(serving['glass']),
      storage: strOrNull(serving['storage']),
      checkedAt: strOrNull(json['checked_at']),
    );
  }
}
