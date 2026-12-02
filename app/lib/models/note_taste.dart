import 'json.dart';

/// 맛 구조 한 축. 예) key: sweet, label: "드라이 ↔ 달콤"
class TasteAxis {
  const TasteAxis({required this.key, required this.label, required this.low, required this.high});
  final String key; // sweet · sour · body · intensity
  final String label;
  final String low;
  final String high;

  factory TasteAxis.fromJson(Json json) =>
      TasteAxis(key: str(json['key']), label: str(json['label']), low: str(json['low']), high: str(json['high']));
}

/// 도수 단계 1~5. 예) level 2, label "조금 낮게 (12~15%)"
class AbvLevel {
  const AbvLevel({required this.level, required this.label});
  final int level;
  final String label;

  factory AbvLevel.fromJson(Json json) => AbvLevel(level: (json['level'] as num?)?.toInt() ?? 0, label: str(json['label']));
}

/// 더술닷컴 제품 사진. url 은 웹에 저장한 복사본 주소(/drinks/PR….jpg)라서 앱은 같은 파일을 assets 에서 꺼냅니다.
class DrinkPhoto {
  const DrinkPhoto({required this.url, required this.productUrl, required this.listedName, required this.credit});
  final String url;
  final String productUrl;
  final String listedName;
  final String credit;

  factory DrinkPhoto.fromJson(Json json) => DrinkPhoto(
    url: str(json['url']),
    productUrl: str(json['product_url']),
    listedName: str(json['listed_name']),
    credit: str(json['credit']),
  );
}

/// 술 한 가지. 추천 결과로 올 때는 [categoryName] · [match] · [abvFit] 이 함께 옵니다.
class NoteDrink {
  const NoteDrink({
    required this.id,
    required this.name,
    this.abv,
    this.maker,
    this.photo,
    this.photoMissing,
    this.kind,
    this.ingredients,
    this.volume,
    this.hasFacts = false,
    this.abvFit,
  });
  final String id;
  final String name;
  final num? abv; // 도수(%). 모르면 null
  final String? maker;
  final DrinkPhoto? photo; // 이름 · 도수가 맞는 제품 사진. 없으면 null (다른 술 사진으로 대신하지 않음)
  final String? photoMissing;

  // 더술닷컴 제품 정보(facts)의 종류 · 원재료 · 용량
  final bool hasFacts;
  final String? kind;
  final String? ingredients;
  final String? volume;

  /// "도수 딱 맞음" · "도수 가까움" · "도수 차이 있음" · "도수 미확인" (추천 결과에만)
  final String? abvFit;

  factory NoteDrink.fromJson(Json json) {
    final facts = json['facts'] is Map ? obj(json['facts']) : null;
    return NoteDrink(
      id: str(json['id']),
      name: str(json['name']),
      abv: numOrNull(json['abv']),
      maker: strOrNull(json['maker']),
      photo: json['photo'] is Map ? DrinkPhoto.fromJson(obj(json['photo'])) : null,
      photoMissing: strOrNull(json['photo_missing']),
      hasFacts: facts != null,
      kind: strOrNull(facts?['kind']),
      ingredients: strOrNull(facts?['ingredients']),
      volume: strOrNull(facts?['volume']),
      abvFit: strOrNull(json['abv_fit']),
    );
  }
}

/// 취향 분류 하나(8가지). [profile] 이 없으면 "맛 정보 확인 중"이라 추천에서 빠집니다.
class TasteCategory {
  const TasteCategory({
    required this.id,
    required this.name,
    required this.like,
    this.profile,
    this.aroma,
    this.drinks = const [],
  });
  final String id;
  final String name;
  final String like;
  final Map<String, int>? profile;
  final String? aroma;
  final List<NoteDrink> drinks;

  factory TasteCategory.fromJson(Json json) => TasteCategory(
    id: str(json['id']),
    name: str(json['name']),
    like: str(json['like']),
    profile: json['profile'] is Map
        ? {for (final e in obj(json['profile']).entries) e.key: (e.value as num?)?.toInt() ?? 0}
        : null,
    aroma: strOrNull(json['aroma']),
    drinks: objList(json['drinks'], NoteDrink.fromJson),
  );
}

/// 제품 둘러보기 필터 묶음. 예) axis: flower, values: [동백, 유채, 메밀]
class FilterGroup {
  const FilterGroup({required this.axis, required this.label, required this.values});
  final String axis;
  final String label;
  final List<String> values;

  factory FilterGroup.fromJson(Json json) =>
      FilterGroup(axis: str(json['axis']), label: str(json['label']), values: strList(json['values']));
}

/// GET /note/taste — 취향 찾기 화면을 그리는 데 필요한 모든 것.
class NoteTasteInfo {
  const NoteTasteInfo({
    required this.axes,
    required this.abvLevels,
    required this.aromaTypes,
    required this.categories,
    required this.note,
    required this.drinkPhotoNote,
    required this.filters,
  });
  final List<TasteAxis> axes;
  final List<AbvLevel> abvLevels;
  final List<String> aromaTypes;
  final List<TasteCategory> categories;
  final String note;
  final String drinkPhotoNote;
  final List<FilterGroup> filters;

  factory NoteTasteInfo.fromJson(Json json) => NoteTasteInfo(
    axes: objList(json['axes'], TasteAxis.fromJson),
    abvLevels: objList(json['abv_levels'], AbvLevel.fromJson),
    aromaTypes: strList(json['aroma_types']),
    categories: objList(json['categories'], TasteCategory.fromJson),
    note: str(json['note']),
    drinkPhotoNote: str(json['drink_photo_note']),
    filters: objList(json['filters'], FilterGroup.fromJson),
  );

  /// 도수 단계의 이름. 예) 2 → "조금 낮게 (12~15%)"
  String abvLabel(int level) {
    for (final l in abvLevels) {
      if (l.level == level) return l.label;
    }
    return '';
  }
}

/// POST /note/taste 에 보내는 답: 맛 구조 네 값(0~5) · 도수 단계(1~5) · 향의 결.
class NoteTasteAnswer {
  const NoteTasteAnswer({
    this.sweet = 2,
    this.sour = 2,
    this.body = 3,
    this.intensity = 3,
    this.abv = 2,
    this.aroma = '상관없음',
  });
  final int sweet;
  final int sour;
  final int body;
  final int intensity;
  final int abv;
  final String aroma;

  /// 웹의 START 와 같은 처음 값
  static const start = NoteTasteAnswer();

  /// 축 이름(sweet …)으로 값 읽기
  int axis(String key) => switch (key) {
    'sweet' => sweet,
    'sour' => sour,
    'body' => body,
    'intensity' => intensity,
    _ => 0,
  };

  /// 축 이름으로 값 하나만 바꾼 새 답
  NoteTasteAnswer withAxis(String key, int value) => NoteTasteAnswer(
    sweet: key == 'sweet' ? value : sweet,
    sour: key == 'sour' ? value : sour,
    body: key == 'body' ? value : body,
    intensity: key == 'intensity' ? value : intensity,
    abv: key == 'abv' ? value : abv,
    aroma: aroma,
  );

  NoteTasteAnswer withAroma(String value) =>
      NoteTasteAnswer(sweet: sweet, sour: sour, body: body, intensity: intensity, abv: abv, aroma: value);

  Json toJson() => {'sweet': sweet, 'sour': sour, 'body': body, 'intensity': intensity, 'abv': abv, 'aroma': aroma};

  // "값이 바뀌었어요" 안내를 띄우려면 두 답을 값으로 비교해야 합니다.
  @override
  bool operator ==(Object other) =>
      other is NoteTasteAnswer &&
      other.sweet == sweet &&
      other.sour == sour &&
      other.body == body &&
      other.intensity == intensity &&
      other.abv == abv &&
      other.aroma == aroma;

  @override
  int get hashCode => Object.hash(sweet, sour, body, intensity, abv, aroma);
}

/// POST /note/taste 의 결과. 가장 맞는 분류와, 그 분류 안에서 도수가 가까운 순서의 술.
class NoteTasteResult {
  const NoteTasteResult({
    required this.category,
    required this.categoryMatch,
    required this.drinks,
    required this.drinkPhotoNote,
  });
  final TasteCategory category;
  final int categoryMatch;
  final List<NoteDrink> drinks;
  final String drinkPhotoNote;

  factory NoteTasteResult.fromJson(Json json) => NoteTasteResult(
    category: TasteCategory.fromJson(obj(json['category'])),
    categoryMatch: (json['category_match'] as num?)?.toInt() ?? 0,
    drinks: objList(json['drinks'], NoteDrink.fromJson),
    drinkPhotoNote: str(json['drink_photo_note']),
  );
}
