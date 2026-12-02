// 서버와 통하는 유일한 문: 화면과 컨트롤러는 http 를 직접 부르지 않고 여기 메서드만 씁니다.
// 주소 · 응답 모양은 docs/api.md 의 「제주 술 이야기 노트」를 따르고, 웹의 web/src/lib/api.ts 와 같은 주소를 부릅니다.

import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/json.dart';
import '../models/note_home.dart';
import '../models/note_place.dart';
import '../models/note_product.dart';
import '../models/note_taste.dart';
import '../models/note_trip.dart';

/// 서버가 돌려준 오류(또는 서버에 닿지 못한 상황)를 한국어 메시지로 담습니다.
class ApiException implements Exception {
  final String message;
  final int? statusCode; // 서버에 닿지 못했으면 null

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

/// 서버(FastAPI)와 통하는 **유일한 문**. 서버 오류는 모두 한국어 메시지를 담은 [ApiException] 으로 바뀌어 나옵니다.
/// [client] 를 밖에서 넣을 수 있게 해 두면 테스트에서 가짜 서버를 꽂을 수 있습니다.
class ApiClient {
  final http.Client _client;
  final String baseUrl;

  ApiClient({http.Client? client, String? baseUrl})
    : _client = client ?? http.Client(),
      baseUrl = baseUrl ?? Config.apiUrl;

  // ── 제주 술 이야기 노트 (/note) ──

  Future<NoteHome> getNoteHome() async => NoteHome.fromJson(await _getMap('/note'));

  Future<List<NoteProductSummary>> getNoteProducts() async =>
      objList(await _send('GET', '/note/products'), NoteProductSummary.fromJson);

  Future<NoteProductDetail> getNoteProduct(String id) async =>
      NoteProductDetail.fromJson(await _getMap('/note/products/${Uri.encodeComponent(id)}'));

  Future<NoteTasteInfo> getNoteTaste() async => NoteTasteInfo.fromJson(await _getMap('/note/taste'));

  Future<NoteTasteResult> postNoteTaste(NoteTasteAnswer answer) async =>
      NoteTasteResult.fromJson(obj(await _send('POST', '/note/taste', body: answer.toJson())));

  Future<NoteShops> getNoteShops() async => NoteShops.fromJson(await _getMap('/note/shops'));

  Future<NoteBrewery> getNoteBrewery() async => NoteBrewery.fromJson(await _getMap('/note/brewery'));

  Future<NoteTripInfo> getNoteTrip() async => NoteTripInfo.fromJson(await _getMap('/note/trip'));

  /// 여행 취향 세 가지(style · companion · season)로 코스를 추천받습니다.
  Future<NoteTripResult> postNoteTrip(Map<String, String> answer) async =>
      NoteTripResult.fromJson(obj(await _send('POST', '/note/trip', body: answer)));

  /// 코스 하나. 저장한 코스를 다시 열 때 씁니다. [season] 에 따라 꽃 정류장이 바뀝니다.
  Future<NoteCourse> getNoteCourse(String id, {String? season}) async => NoteCourse.fromJson(
    await _getMap('/note/courses/${Uri.encodeComponent(id)}', query: {'season': ?season}),
  );

  // ── 내부 ──

  Future<Json> _getMap(String path, {Map<String, String>? query}) async =>
      obj(await _send('GET', path, query: query));

  Future<dynamic> _send(String method, String path, {Map<String, String>? query, Object? body}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: (query == null || query.isEmpty) ? null : query);
    final request = http.Request(method, uri);
    request.headers['Accept'] = 'application/json';
    if (body != null) {
      request.headers['Content-Type'] = 'application/json; charset=utf-8';
      request.body = jsonEncode(body);
    }

    final http.Response response;
    try {
      response = await http.Response.fromStream(await _client.send(request).timeout(const Duration(seconds: 30)));
    } catch (_) {
      // 서버가 꺼져 있거나 주소가 틀린 경우. 앱이 죽지 않고 안내 문구를 보여 주게 합니다.
      throw const ApiException('서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.');
    }

    // 한글이 깨지지 않도록 바이트를 직접 UTF-8 로 풉니다.
    final text = utf8.decode(response.bodyBytes);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (text.isEmpty) return null;
      return jsonDecode(text);
    }
    throw ApiException(_detailOf(text, response.statusCode), statusCode: response.statusCode);
  }

  /// 오류 본문 `{detail: "..."}` 에서 설명을 꺼냅니다. 모양이 다르면 기본 문구.
  String _detailOf(String text, int status) {
    try {
      final json = jsonDecode(text);
      if (json is Map && json['detail'] is String) return json['detail'] as String;
    } catch (_) {}
    if (status == 404) return '찾을 수 없어요.';
    return '서버 오류 ($status)';
  }

  void close() => _client.close();
}
