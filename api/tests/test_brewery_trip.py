"""양조장 여행 — 내 위치(또는 출발점)에서 차로 갈 수 있는 시간 안의 양조장 가운데, 손님이 고른 것에 맞는 한 곳 + 다른 후보."""

from services import brewery_trip, note

BASE = {"start": "airport", "reach": "any", "purpose": "any", "drink": "any"}
SEONGSAN_GPS = {"start": None, "lat": 33.458, "lng": 126.942}  # 성산 근처 내 위치


def post(client, **change):
    return client.post("/note/brewery-trip", json={**BASE, **change})


def test_three_questions_ask_reach_not_how_many(client):
    """양조장은 보통 한 곳만 들르니 '몇 곳'이 아니라 '차로 얼마나 갈 수 있는지'를 묻습니다."""
    body = client.get("/note/brewery-trip").json()
    assert [q["key"] for q in body["questions"]] == ["reach", "purpose", "drink"]
    assert [o["value"] for o in body["questions"][0]["options"]] == ["near", "hour", "any"]
    assert [o["value"] for o in body["questions"][1]["options"]] == ["class", "tour", "any"]
    assert body["start_points"] == note.nearby_data()["start_points"]
    assert body["total"] == len(note.nearby_data()["places"])


def test_closed_breweries_are_not_in_data():
    """운영 흔적을 찾지 못한 덕두도가 · 제주커피수목원은 데이터에서 뺐습니다."""
    ids = {p["id"] for p in note.nearby_data()["places"]}
    assert not ids & {"deokdoo", "coffee-arboretum"}


def test_one_pick_and_two_other_candidates(client):
    body = post(client).json()
    ids = [body["pick"]["place"]["id"]] + [o["place"]["id"] for o in body["others"]]
    assert len(body["others"]) == brewery_trip.OTHER_COUNT
    assert len(set(ids)) == len(ids)  # 같은 곳을 두 번 넣지 않음
    assert body["pick"]["travel_min"] >= 5 and body["pick"]["travel_km"] > 0
    assert body["pick"]["stay_min"] == brewery_trip.VISIT_MINUTES


def test_reach_limits_travel_time(client):
    for reach, limit in (("near", 30), ("hour", 60)):
        body = post(client, reach=reach).json()
        for visit in [body["pick"], *body["others"]]:
            assert visit["travel_min"] <= limit


def test_nothing_in_reach_falls_back_with_notice(client):
    """한림항에서 30분 안에 맞는 곳이 적어도 추천은 하나 나오고, 없을 때는 안내가 붙습니다."""
    body = post(client, start=None, lat=33.12, lng=126.27, reach="near").json()  # 모슬포 남쪽 바닷가
    assert body["pick"]["place"]["id"]
    if body["pick"]["travel_min"] > 30:
        assert any("30분 안에 닿는 양조장이 없어" in n for n in body["notices"])


def test_purpose_class_picks_class_brewery_and_longer_stay(client):
    body = post(client, start="jungmun", purpose="class", reach="near").json()
    pick = body["pick"]
    assert "class" in pick["place"]["activities"]  # 중문 → 곶밭마켓(진 클래스)
    assert pick["stay_min"] == brewery_trip.CLASS_MINUTES
    assert any("클래스" in r for r in pick["reasons"])


def test_drink_type_is_reflected(client):
    body = post(client, drink="spirit", **SEONGSAN_GPS, reach="hour").json()
    assert "spirit" in body["pick"]["place"]["drink_types"]


def test_wider_reach_finds_the_wanted_drink(client):
    """성산에서 30분 안에는 탁주 양조장이 없으면 안내하고, '멀어도 괜찮아요'면 탁주 양조장을 찾습니다."""
    near = post(client, start="seongsan", reach="near", drink="takju").json()
    if "takju" not in near["pick"]["place"]["drink_types"]:
        assert any("탁주" in n and "시간을 늘려" in n for n in near["notices"])
    far = post(client, start="seongsan", reach="any", drink="takju").json()
    assert "takju" in far["pick"]["place"]["drink_types"]


def test_class_wins_over_distance_when_reach_allows(client):
    """한 곳만 가니 '맞는 곳'이 먼저 — 공항에서 1시간 안이면 가까운 곳보다 클래스가 되는 곳."""
    body = post(client, reach="hour", purpose="class").json()
    assert "class" in body["pick"]["place"]["activities"]


def test_gps_start_is_my_location_and_nearby(client):
    body = post(client, **SEONGSAN_GPS, reach="near").json()
    assert body["start"]["id"] == "gps" and body["start"]["label"] == "내 위치"
    assert body["title"] == "내 위치에서 가기 좋은 양조장"
    assert body["pick"]["place"]["area"].startswith("동부")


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
    assert len(body["notices"]) == 1


def test_unknown_start_is_404_and_bad_answer_is_422(client):
    assert post(client, start="nowhere").status_code == 404
    assert post(client, reach="week").status_code == 422
    assert post(client, purpose="shop").status_code == 422  # 술 사 오기는 '내 위치로 찾기'로 옮김
    assert client.post("/note/brewery-trip", json={"start": "airport", "length": "day", "purpose": "any", "drink": "any"}).status_code == 422


def test_drink_type_mapping():
    assert brewery_trip.drink_type("연하", "탁주(고도)") == "takju"
    assert brewery_trip.drink_type("만다린 탁주", None) == "takju"
    assert brewery_trip.drink_type("오메기술", "약주, 청주") == "yakju"
    assert brewery_trip.drink_type("고소리술", "증류주") == "spirit"
    assert brewery_trip.drink_type("녹고의 눈물", "리큐르/기타주류") == "fruit"


def test_thirty_spots_with_photo_and_credit():
    spots = note.load_data()["brewery_trip"]["spots"]
    assert len(spots) == 30 and len({s["id"] for s in spots}) == 30
    for spot in spots:
        assert spot["photo"]["url"] == f"/spots/{spot['id']}.jpg"
        assert spot["photo"]["credit"] and spot["photo"]["license"] and spot["photo"]["source_url"].startswith("https://commons.wikimedia.org/")
        assert 33.1 < spot["lat"] < 33.6 and 126.1 < spot["lng"] < 127.0  # 제주 안


def test_pick_comes_with_nearest_spots(client):
    """성산 근처 양조장(제주바당)을 고르면 동쪽 명소가, 가까운 순으로 붙습니다."""
    body = post(client, **SEONGSAN_GPS, reach="near").json()
    spots = body["spots"]
    assert len(spots) == 3
    assert [s["travel_km"] for s in spots] == sorted(s["travel_km"] for s in spots)
    assert all(s["area"].startswith("동부") for s in spots)
    assert body["spot_note"]


def test_spot_photos_exist_in_web():
    """data 에 적은 사진 파일이 웹(public/spots)에 실제로 있어야 화면이 깨지지 않습니다."""
    from pathlib import Path

    public = Path(__file__).resolve().parents[2] / "web" / "public"
    for spot in note.load_data()["brewery_trip"]["spots"]:
        assert (public / spot["photo"]["url"].lstrip("/")).exists(), spot["id"]
