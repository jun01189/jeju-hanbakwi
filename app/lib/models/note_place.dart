// ③ 판매처(GET /note/shops) 와 ④ 양조장(GET /note/brewery) 응답 모양.
import 'json.dart';

/// 구매처 한 곳. 모르는 칸은 null 이고, 화면에서 "확인 필요"로 보여 줍니다.
class NoteShop {
  const NoteShop({
    required this.id,
    required this.name,
    required this.region,
    required this.type,
    this.address,
    this.phone,
    this.hours,
    this.items,
    this.checkedAt,
    required this.source,
  });
  final String id;
  final String name;
  final String region;
  final String type;
  final String? address;
  final String? phone;
  final String? hours;
  final String? items;
  final String? checkedAt;
  final NoteSource source;

  /// 지도 검색어. 주소를 모르면 이름으로 찾습니다.
  String get mapQuery => address ?? '제주 $name';

  factory NoteShop.fromJson(Json json) => NoteShop(
    id: str(json['id']),
    name: str(json['name']),
    region: str(json['region']),
    type: str(json['type']),
    address: strOrNull(json['address']),
    phone: strOrNull(json['phone']),
    hours: strOrNull(json['hours']),
    items: strOrNull(json['items']),
    checkedAt: strOrNull(json['checked_at']),
    source: NoteSource.fromJson(obj(json['source'])),
  );
}

class NoteShops {
  const NoteShops({
    required this.official,
    required this.officialStatus,
    required this.onlineNotice,
    required this.regions,
    required this.types,
    required this.giftTitle,
    required this.giftBody,
    this.giftItems,
    this.giftPrice,
    required this.referenceNote,
    required this.reference,
  });
  final List<NoteShop> official; // 기업이 준 공식 판매처. 아직 없으면 빈 목록
  final String officialStatus;
  final String onlineNotice;
  final List<String> regions;
  final List<String> types;
  final String giftTitle;
  final String giftBody;
  final List<String>? giftItems;
  final String? giftPrice;
  final String referenceNote;
  final List<NoteShop> reference; // 탐라아라길 판매처가 아닌 참고 구매처

  factory NoteShops.fromJson(Json json) {
    final gift = obj(json['gift']);
    return NoteShops(
      official: objList(json['official'], NoteShop.fromJson),
      officialStatus: str(json['official_status']),
      onlineNotice: str(json['online_notice']),
      regions: strList(json['regions']),
      types: strList(json['types']),
      giftTitle: str(gift['title']),
      giftBody: str(gift['body']),
      giftItems: gift['items'] is List ? strList(gift['items']) : null,
      giftPrice: strOrNull(gift['price']),
      referenceNote: str(json['reference_note']),
      reference: objList(json['reference'], NoteShop.fromJson),
    );
  }
}

/// 역사 한 칸. 예) 고려 · 증류주가 전해진 길
class TimelineItem {
  const TimelineItem({required this.era, required this.title, required this.body});
  final String era;
  final String title;
  final String body;

  factory TimelineItem.fromJson(Json json) =>
      TimelineItem(era: str(json['era']), title: str(json['title']), body: str(json['body']));
}

class NoteBrewery {
  const NoteBrewery({
    required this.nameStory,
    required this.timeline,
    required this.company,
    required this.companySource,
    required this.process,
    required this.processNote,
    required this.visit,
    required this.mapQuery,
    required this.transit,
    required this.transitUrl,
    required this.experiences,
    required this.fixedNotices,
  });
  final List<LabeledText> nameStory; // 탐라 + 아락
  final List<TimelineItem> timeline;
  final List<LabeledText> company;
  final String companySource;
  final List<LabeledText> process; // 원료 → 발효 → 증류 → 숙성 → 병입
  final String processNote;

  /// 운영 여부 · 운영시간 · 예약 방법 · 체험 프로그램. 값이 null 이면 기업 확인 전.
  final List<(String, String?)> visit;
  final String mapQuery;
  final String transit;
  final String transitUrl;
  final List<LabeledText> experiences;
  final List<String> fixedNotices;

  factory NoteBrewery.fromJson(Json json) {
    final visit = obj(json['visit']);
    return NoteBrewery(
      nameStory: objList(json['name_story'], (j) => LabeledText(str(j['word']), str(j['meaning']))),
      timeline: objList(json['timeline'], TimelineItem.fromJson),
      company: objList(json['company'], (j) => LabeledText(str(j['label']), str(j['value']))),
      companySource: str(json['company_source']),
      process: objList(json['process'], (j) => LabeledText(str(j['step']), str(j['body']))),
      processNote: str(json['process_note']),
      visit: [
        ('운영 여부', strOrNull(visit['open'])),
        ('운영시간', strOrNull(visit['hours'])),
        ('예약 방법', strOrNull(visit['reservation'])),
        ('체험 프로그램', strOrNull(visit['programs'])),
      ],
      mapQuery: str(visit['map_query']),
      transit: str(visit['transit']),
      transitUrl: str(visit['transit_url']),
      experiences: objList(json['experiences'], (j) => LabeledText(str(j['title']), str(j['body']))),
      fixedNotices: strList(json['fixed_notices']),
    );
  }
}
