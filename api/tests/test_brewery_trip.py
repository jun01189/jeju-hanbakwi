"""양조장 여행 코스 — 손님이 고른 조건대로, 운영이 확인된 양조장만으로 동선 · 시간표를 짜는지."""

from services import brewery_trip, note

BASE = {"start": "airport", "length": "day", "purpose": "any", "drink": "any", "day": "any", "transport": "taxi"}


def post(client, **change):
    return client.post("/note/brewery-trip", json={**BASE, **change})


def test_questions_are_for_brewery_visitors(client):
    body = client.get("/note/brewery-trip").json()
    keys = [q["key"] for q in body["questions"]]
    assert keys == ["start", "length", "purpose", "drink", "day", "transport"]
    start = body["questions"][0]
    assert {o["value"] for o in start["options"]} == {s["id"] for s in note.nearby_data()["start_points"]}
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
    body = post(client, drink="spirit", start="seongsan", length="half").json()
    assert all("spirit" in s["place"]["drink_types"] for s in body["stops"])


def test_known_closed_day_is_skipped(client):
    # 술도가 제주바당은 수요일 휴무(출처: 케이트립팁스) — 성산에서 출발해도 수요일엔 빠져야 함
    wednesday = post(client, start="seongsan", day="수").json()
    assert "술도가 제주바당" not in [s["place"]["name"] for s in wednesday["stops"]]
    assert "술도가 제주바당" in wednesday["skipped_closed"]
    thursday = post(client, start="seongsan", day="목").json()
    assert "술도가 제주바당" in [s["place"]["name"] for s in thursday["stops"]]


def test_route_stays_on_the_start_side(client):
    """동쪽(성산)에서 반나절이면 동부 양조장만 — 섬을 가로지르지 않음."""
    body = post(client, start="seongsan", length="half").json()
    assert all(s["place"]["area"].startswith("동부") for s in body["stops"])


def test_car_notice_says_driver_does_not_taste(client):
    car = post(client, transport="car").json()
    assert any("운전하는 사람은 시음하지 않습니다" in n for n in car["notices"])
    taxi = post(client, transport="taxi").json()
    assert not any("운전하는 사람은" in n for n in taxi["notices"])


def test_unknown_start_is_404_and_bad_answer_is_422(client):
    assert post(client, start="nowhere").status_code == 404
    assert post(client, length="week").status_code == 422


def test_drink_type_mapping():
    assert brewery_trip.drink_type("연하", "탁주(고도)") == "takju"
    assert brewery_trip.drink_type("만다린 탁주", None) == "takju"
    assert brewery_trip.drink_type("오메기술", "약주, 청주") == "yakju"
    assert brewery_trip.drink_type("고소리술", "증류주") == "spirit"
    assert brewery_trip.drink_type("녹고의 눈물", "리큐르/기타주류") == "fruit"
