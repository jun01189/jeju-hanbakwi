"""양조장 대표 사진(TourAPI) — 이름 · 거리 · 공공누리 유형이 맞는 사진만 고르고, 없으면 비워 두는지. TourAPI 는 부르지 않습니다."""

import json

from services import note
from tools import sync_brewery_photos as sync

PLACE = {"id": "gott-batt", "name": "제주곶밭 곶밭마켓", "lat": 33.26447, "lng": 126.37841}
ITEM = {
    "contentid": "123",
    "title": "곶밭마켓&스튜디오",
    "mapy": "33.2646",
    "mapx": "126.3785",
    "firstimage": "http://tong.visitkorea.or.kr/cms/resource/1.jpg",
    "cpyrhtDivCd": "Type1",
}


def test_name_match_ignores_spaces_and_company_words():
    assert sync.name_matches("제주곶밭 곶밭마켓", "곶밭마켓&스튜디오")
    assert sync.name_matches("술다끄는집", "농업회사법인 (주)술다끄는 집")
    assert not sync.name_matches("술다끄는집", "성읍민속마을")


def test_pick_match_needs_name_distance_photo_and_license():
    assert sync.pick_match(PLACE, [ITEM]) is ITEM
    assert sync.pick_match(PLACE, [{**ITEM, "mapy": "33.50"}]) is None  # 이름은 같아도 멀면(26km) 다른 곳
    assert sync.pick_match(PLACE, [{**ITEM, "firstimage": ""}]) is None
    assert sync.pick_match(PLACE, [{**ITEM, "cpyrhtDivCd": "Type4"}]) is None  # 변경 · 상업 제한 유형은 쓰지 않음
    assert sync.pick_match(PLACE, [{**ITEM, "title": "중문 관광단지"}]) is None


def test_photo_entry_is_https_with_credit():
    entry = sync.photo_entry(ITEM)
    assert entry["url"].startswith("https://")
    assert entry["license"].startswith("공공누리 제1유형") and entry["credit"] == "한국관광공사"


def test_places_get_photo_or_none(tmp_path, monkeypatch, client):
    file = tmp_path / "brewery_photos.json"
    file.write_text(json.dumps({"gott-batt": sync.photo_entry(ITEM)}, ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(note, "BREWERY_PHOTO_FILE", file)
    places = {p["id"]: p for p in note.nearby_data()["places"]}
    assert places["gott-batt"]["photo"]["content_id"] == "123"
    assert places["citrus"]["photo"] is None

    body = client.post("/note/brewery-trip", json={"start": "jungmun", "length": "half", "purpose": "class", "drink": "any"}).json()
    first = body["stops"][0]["place"]
    assert first["id"] == "gott-batt" and first["photo"]["url"].startswith("https://")


def test_missing_photo_file_means_no_photos(tmp_path, monkeypatch):
    monkeypatch.setattr(note, "BREWERY_PHOTO_FILE", tmp_path / "none.json")
    assert all(p["photo"] is None for p in note.nearby_data()["places"])
