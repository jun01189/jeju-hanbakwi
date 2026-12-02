"""양조장 여행 코스 — 내 위치(또는 출발점)에서 손님이 고른 세 가지대로, 운영이 확인된 양조장만으로 동선 · 시간표를 짜는지."""

from services import brewery_trip, note

BASE = {"start": "airport", "length": "day", "purpose": "any", "drink": "any"}
SEONGSAN_GPS = {"start": None, "lat": 33.458, "lng": 126.942}  # 성산 근처 내 위치


def post(client, **change):
    return client.post("/note/brewery-trip", json={**BASE, **change})


def test_only_three_simple_questions(client):
    """출발지 · 요일 · 이동 방법은 묻지 않습니다(출발지는 GPS). GPS 를 못 쓸 때의 출발점만 함께 줍니다."""
    body = client.get("/note/brewery-trip").json()
    assert [q["key"] for q in body["questions"]] == ["length", "purpose", "drink"]
    assert body["start_points"] == note.nearby_data()["start_points"]
    assert body["total"] == len(note.nearby_data()["places"])


def test_closed_breweries_are_not_in_data():
    """운영 흔적을 찾지 못한 덕두도가 · 제주커피수목원은 데이터에서 뺐습니다."""
    ids = {p["id"] for p in note.nearby_data()["places"]}
    assert not ids & {"deokdoo", "coffee-arboretum"}


def test_stop_count_follows_length(client):
    for length, count in brewery_trip.STOP_COUNT.items():
        body = post(client, length=length).json()
        assert len(body["stops"]) == count
        assert len({s["place"]["id"] for s in body["stops"]}) == count  # 같은 곳을 두 번 넣지 않음


def test_timetable_moves_forward_and_has_lunch(client):
    body = post(client, length="full").json()
    times = []
    for stop in body["stops"]:
        times += [stop["arrive"], stop["leave"]]
        assert stop["travel_min"] >= 5 and stop["travel_km"] > 0
    assert times == sorted(times) and times[0] >= "10:00"
    assert sum(s["lunch_after"] for s in body["stops"]) == 1
    assert body["end_time"] > times[-1]


def test_half_day_has_no_lunch(client):
    body = post(client, length="half").json()
    assert not any(s["lunch_after"] for s in body["stops"])


def test_purpose_class_picks_class_brewery_and_longer_stay(client):
    body = post(client, start="jungmun", purpose="class", length="half").json()
    first = body["stops"][0]
    assert "class" in first["place"]["activities"]  # 중문 → 곶밭마켓(진 클래스)
    assert first["stay_min"] == brewery_trip.CLASS_MINUTES
    assert any("클래스" in r for r in first["reasons"])


def test_drink_type_is_reflected(client):
    body = post(client, drink="spirit", **SEONGSAN_GPS, length="half").json()
    assert all("spirit" in s["place"]["drink_types"] for s in body["stops"])


def test_gps_start_is_my_location(client):
    body = post(client, **SEONGSAN_GPS, length="half").json()
    assert body["start"]["id"] == "gps" and body["start"]["label"] == "내 위치"
    assert body["title"].startswith("내 위치에서 출발하는")
    assert all(s["place"]["area"].startswith("동부") for s in body["stops"])


def test_gps_outside_jeju_starts_from_airport(client):
    body = post(client, start=None, lat=37.5665, lng=126.978).json()  # 서울
    assert body["start"]["id"] == "airport"
    assert any("제주 밖" in n for n in body["notices"])


def test_needs_gps_or_start_point(client):
    assert post(client, start=None).status_code == 422


def test_only_visit_check_notice_by_default(client):
    """안내는 '방문 전 확인' 하나만(조건에 따라 설명이 더 붙을 수 있음). 운전자 시음 금지는 그 안에 함께."""
    body = post(client).json()
    assert body["notices"][0].startswith("방문 전 꼭 전화로 확인해 주세요")
    assert "운전하는 분은 시음하지 않습니다" in body["notices"][0]
    assert not any("렌터카" in n or "택시" in n or "요일" in n for n in body["notices"])


def test_route_stays_on_the_start_side(client):
    """동쪽(성산)에서 반나절이면 동부 양조장만 — 섬을 가로지르지 않음."""
    body = post(client, start="seongsan", length="half").json()
    assert body["start"]["label"] == "성산항"
    assert all(s["place"]["area"].startswith("동부") for s in body["stops"])


def test_unknown_start_is_404_and_bad_answer_is_422(client):
    assert post(client, start="nowhere").status_code == 404
    assert post(client, length="week").status_code == 422


def test_drink_type_mapping():
    assert brewery_trip.drink_type("연하", "탁주(고도)") == "takju"
    assert brewery_trip.drink_type("만다린 탁주", None) == "takju"
    assert brewery_trip.drink_type("오메기술", "약주, 청주") == "yakju"
    assert brewery_trip.drink_type("고소리술", "증류주") == "spirit"
    assert brewery_trip.drink_type("녹고의 눈물", "리큐르/기타주류") == "fruit"
