// 테스트에서 함께 쓰는 가짜 서버 응답과 가짜 ApiClient.
// JSON 모양은 실제 로컬 서버(GET/POST /note …)의 응답을 줄여서 옮겼습니다(docs/api.md 와 같음).
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:jeju_hanbakwi/api/api_client.dart';

/// 한글이 깨지지 않도록 UTF-8 로 응답을 만들어 주는 도우미.
http.Response jsonResponse(Object body, [int status = 200]) => http.Response.bytes(
  utf8.encode(jsonEncode(body)),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

final homeJson = {
  'notice': {
    'learning': '학습용 결과물(공식 안내 아님)',
    'health': '지나친 음주는 건강을 해칩니다.',
    'source': '제품 정보 출처: 탐라아라길',
    'brand_use': '과제용으로만 사용',
    'adult': '술 정보는 만 19세 이상 성인을 위한 안내입니다.',
  },
  'hero': {
    'title': '제주 술 이야기 노트',
    'poem': ['겨울 동백 붉은 숨,', '봄 유채 노란 바람,'],
    'poem_note': '자체 창작 시 구절',
  },
  'flowers': [
    {'id': 'dongbaek', 'name': '동백', 'season': '겨울', 'story': '겨울 숲을 붉게 물들이는 꽃.'},
  ],
};

Map<String, dynamic> productJson(String id, String series, {String? flower, List<String> situation = const [], String story = '자연'}) => {
  'id': id,
  'series': series,
  'name': id,
  'tags': {'flower': flower, 'season': null, 'situation': situation, 'story': story},
  'poem': '한 줄 시',
  'headline': '머리말',
};

final productsJson = [
  productJson('flower-yuchae', '꽃술', flower: '유채', situation: ['선물용']),
  productJson('pairing-heukdon', '푸드페어링', situation: ['식사 자리'], story: '사람'),
];

final productDetailJson = {
  ...productJson('flower-yuchae', '꽃술', flower: '유채'),
  'story': '유채꽃 들판의 이야기',
  'kind': null,
  'abv': '16%',
  'ingredients': null,
  'origin': null,
  'volume': null,
  'taste': {'sweet': null, 'sour': null, 'aroma': null, 'body': null, 'finish': null},
  'notes': {'first': null, 'palate': null, 'finish': null},
  'pairing': null,
  'serving': {'temperature': null, 'glass': null, 'storage': null},
  'checked_at': null,
};

Map<String, dynamic> drinkJson(String id, String name, num? abv, {bool photo = true, bool facts = true}) => {
  'no': 1,
  'id': id,
  'name': name,
  'abv': abv,
  'maker': '제주샘주',
  'photo': photo
      ? {
          'url': '/drinks/PR00000323.jpg',
          'product_id': 'PR00000323',
          'product_url': 'https://thesool.com/x',
          'listed_name': name,
          'credit': '더술닷컴 제품 정보',
        }
      : null,
  'photo_missing': photo ? null : '같은 이름의 제품을 찾지 못함',
  'facts': facts ? {'kind': '약주, 청주', 'ingredients': '백미, 누룩, 감귤 진피, 효모', 'volume': '375ml'} : null,
};

final tasteInfoJson = {
  'rule': ['1. 맛 구조'],
  'axes': [
    {'key': 'sweet', 'label': '드라이 ↔ 달콤', 'low': '드라이', 'high': '달콤'},
    {'key': 'sour', 'label': '부드러운 ↔ 상큼한', 'low': '부드러운', 'high': '상큼한'},
    {'key': 'body', 'label': '가벼운 ↔ 묵직한', 'low': '가벼운', 'high': '묵직한'},
    {'key': 'intensity', 'label': '은은한 ↔ 강렬한', 'low': '은은한', 'high': '강렬한'},
  ],
  'abv_levels': [
    {'level': 1, 'label': '낮게 (8% 안팎)', 'target': 8},
    {'level': 2, 'label': '조금 낮게 (12~15%)', 'target': 13},
    {'level': 3, 'label': '중간 (16~21%)', 'target': 18},
    {'level': 4, 'label': '조금 높게 (25~30%)', 'target': 27},
    {'level': 5, 'label': '높게 (40% 이상)', 'target': 42},
  ],
  'aroma_types': ['상관없음', '과일·꽃', '곡물·누룩'],
  'categories': [
    {
      'id': 'sweet-fruit',
      'name': '달콤하고 과일향이 풍부한 술',
      'like': '스위트 와인을 좋아하는 취향',
      'profile': {'sweet': 5, 'sour': 2, 'body': 2, 'intensity': 4},
      'aroma': '과일·꽃',
      'photo': null,
      'drinks': [drinkJson('sool-01', '니모메', 11)],
    },
    {
      'id': 'etc',
      'name': '기타',
      'like': '확인 중',
      'profile': null,
      'aroma': null,
      'photo': null,
      'drinks': [drinkJson('sool-99', '미확인술', null, photo: false, facts: false)],
    },
  ],
  'note': '맛 구조는 분류의 경향입니다.',
  'photo_note': '대표 이미지',
  'drink_photo_note': '술 사진은 더술닷컴에서 옮김',
  'filters': [
    {'axis': 'flower', 'label': '꽃 향으로', 'values': ['동백', '유채']},
    {'axis': 'food', 'label': '제주 음식과 함께', 'values': ['푸드페어링']},
  ],
};

final tasteResultJson = {
  'category': {
    'id': 'grain-classic',
    'name': '은은한 곡물향과 전통적인 풍미의 술',
    'like': '청주를 좋아하는 취향',
    'profile': {'sweet': 1, 'sour': 1, 'body': 3, 'intensity': 1},
    'aroma': '곡물·누룩',
    'photo': null,
  },
  'category_match': 94,
  'ranking': [],
  'drinks': [
    {
      ...drinkJson('sool-13', '오메기술', 13),
      'category_id': 'grain-classic',
      'category_name': '은은한 곡물향과 전통적인 풍미의 술',
      'category_rank': 1,
      'match': 94,
      'abv_fit': '도수 딱 맞음',
    },
  ],
  'rule': [],
  'note': '',
  'photo_note': '',
  'drink_photo_note': '술 사진은 더술닷컴에서 옮김',
};

Map<String, dynamic> shopJson(String id, String region, String type, {String? address}) => {
  'id': id,
  'name': '$id 판매점',
  'region': region,
  'type': type,
  'address': address,
  'phone': null,
  'hours': null,
  'items': '오메기술',
  'checked_at': '기사 기준',
  'source': {'label': '기사', 'url': 'https://example.com'},
};

final shopsJson = {
  'official': [],
  'official_status': '판매처 정보 준비 중',
  'online_notice': '온라인 구매는 성인 인증이 필요합니다.',
  'regions': ['제주시', '서부'],
  'types': ['양조장 직접 방문', '특산품 판매점'],
  'gift': {'title': '꽃술 선물 패키지', 'body': '꽃술 3종', 'items': null, 'price': null},
  'reference_note': '아래는 탐라아라길 판매처가 아닙니다.',
  'reference': [
    shopJson('hanjan', '제주시', '특산품 판매점'),
    shopJson('saemju', '서부', '양조장 직접 방문', address: '제주시 애월읍 애원로 283'),
  ],
};

final breweryJson = {
  'name_story': [
    {'word': '탐라', 'meaning': '제주의 옛 이름'},
    {'word': '아락', 'meaning': '전통 증류소주'},
  ],
  'timeline': [
    {'era': '고려', 'title': '증류주가 전해진 길', 'body': '고려 시대에 전해졌습니다.'},
  ],
  'company': [
    {'label': '기업명', 'value': '탐라아라길 농업회사법인(주)'},
  ],
  'company_source': '기업 과제 소개 영상',
  'process': [
    {'step': '원료', 'body': '곡물을 고릅니다.'},
  ],
  'process_note': '일반적인 공정입니다.',
  'visit': {
    'open': null,
    'hours': null,
    'reservation': null,
    'programs': null,
    'map_query': '제주특별자치도 제주시 구좌읍',
    'transit': '버스정보시스템에서 확인해 주세요.',
    'transit_url': 'https://bus.jeju.go.kr',
  },
  'experiences': [
    {'title': '라벨 만들기', 'body': '기획 제안'},
  ],
  'fixed_notices': ['방문 전 운영 여부를 확인해 주세요.'],
};

final tripInfoJson = {
  'questions': [
    {
      'key': 'style',
      'question': '여행 스타일은?',
      'options': [
        {'value': '자연', 'label': '자연'},
      ],
    },
    {
      'key': 'season',
      'question': '여행 계절은?',
      'options': [
        {'value': '봄', 'label': '봄'},
        {'value': '겨울', 'label': '겨울'},
      ],
    },
  ],
  'notice': '대중교통으로 이동하도록 설계했습니다.',
  'source': {'label': '비짓제주', 'url': 'https://www.visitjeju.net'},
};

Map<String, dynamic> courseJson(String id, String title) => {
  'id': id,
  'title': title,
  'ip': '오름',
  'poem': '바람이 먼저 오르는 둥근 언덕',
  'jeju_word': {'word': '오름', 'meaning': '작은 화산체'},
  'products': '꽃술',
  'duration': '반나절',
  'stops': [
    {'name': '아부오름', 'note': '오름 산책', 'spot': {'lat': 33.4, 'lng': 126.7, 'image_url': null, 'image_credit': null}},
    {'name': '탐라아라길 양조장 (구좌읍)', 'note': '양조장 방문', 'spot': null},
  ],
};

final tripResultJson = {
  'best': courseJson('oreum', '오름과 바람 코스'),
  'others': [courseJson('flowers', '사계절 꽃길 코스')],
  'tip': '봄에는 유채꽃 길을 더했어요.',
  'notice': '',
};

/// 주소별로 위 JSON 을 돌려주는 가짜 서버. [fail] 이면 모든 요청에 503.
/// [requests] 에 어떤 주소가 불렸는지 남깁니다.
class FakeServer {
  FakeServer({this.fail = false});
  bool fail;
  final List<http.Request> requests = [];

  ApiClient client() => ApiClient(baseUrl: 'http://fake', client: _MockHttp(this));

  http.Response handle(http.Request req) {
    requests.add(req);
    if (fail) return jsonResponse({'detail': '지금은 쓸 수 없어요.'}, 503);
    final path = req.url.path;
    final post = req.method == 'POST';
    return switch (path) {
      '/note' => jsonResponse(homeJson),
      '/note/products' => jsonResponse(productsJson),
      '/note/products/flower-yuchae' => jsonResponse(productDetailJson),
      '/note/taste' => jsonResponse(post ? tasteResultJson : tasteInfoJson),
      '/note/shops' => jsonResponse(shopsJson),
      '/note/brewery' => jsonResponse(breweryJson),
      '/note/trip' => jsonResponse(post ? tripResultJson : tripInfoJson),
      '/note/courses/oreum' => jsonResponse(courseJson('oreum', '오름과 바람 코스')),
      _ => jsonResponse({'detail': '그런 제품이 없어요.'}, 404),
    };
  }
}

class _MockHttp extends http.BaseClient {
  _MockHttp(this.server);
  final FakeServer server;

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) async {
    final response = server.handle(request as http.Request);
    return http.StreamedResponse(Stream.value(response.bodyBytes), response.statusCode, headers: response.headers);
  }
}
