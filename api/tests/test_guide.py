"""술길 안내 챗봇 — 노트 자료만으로 양조장 · 구매처 · 체험을 답하는지."""

from services import guide


def ask(client, **body):
    response = client.post("/note/guide", json=body)
    assert response.status_code == 200, response.text
    return response.json()


def known_place_ids() -> set[str]:
    from services import sellers
    return {p["id"] for p in guide.breweries()} | {s["id"] for s in sellers.all_sellers()}


def test_guide_info_has_greeting_and_examples(client):
    info = client.get("/note/guide").json()
    assert info["greeting"] and len(info["examples"]) >= 3
    assert "저장하지 않아요" in info["privacy"] and "전화로 확인" in info["notice"]


def test_buy_question_with_drink_and_area(client):
    """'맑은바당 서귀포 근처에서 살 수 있어?' → 빚는 양조장 + 서귀포에서 가까운 가게 세 곳."""
    body = ask(client, message="맑은바당 지금 서귀포 근처에서 살 수 있는 곳 있어?")
    assert body["drink"] == "맑은바당" and body["intent"] == "buy"
    assert body["origin"]["label"].startswith("서귀포")
    assert body["breweries"][0]["id"] == "jeju-badang" and body["breweries"][0]["can_buy"] is True
    assert len(body["sellers"]) == 3 and all(s["kind"] in ("sool", "brewery") for s in body["sellers"])
    assert "전화로 확인" in body["reply"]  # 가게 재고는 자료에 없으니 지어내지 않음


def test_where_question_names_the_brewery(client):
    body = ask(client, message="니모메 만드는 양조장 어디야?")
    assert body["intent"] == "where" and body["breweries"][0]["name"] == "제주샘주"
    assert "제주샘주예요" in body["reply"]  # 받침 없으면 '예요'
    assert body["sellers"] == [] and body["suggestions"]


def test_visit_question_lists_experience_breweries_near_area(client):
    body = ask(client, message="애월 근처 양조장 체험할 수 있는 곳")
    assert body["intent"] == "visit" and body["origin"]["label"] == "애월"
    first = body["breweries"][0]
    assert first["id"] == "jeju-saemju" and first["travel_min"] is not None
    minutes = [b["travel_min"] for b in body["breweries"]]
    assert minutes == sorted(minutes)
    assert "예약" in body["reply"] and "전화로 확인" in first["booking"]


def test_context_drink_and_gps_are_used_when_message_has_none(client):
    body = ask(client, message="어디서 사?", drink="맑은바당", lat=33.25, lng=126.42)
    assert body["drink"] == "맑은바당" and body["intent"] == "buy"
    assert body["origin"]["label"] is None and len(body["sellers"]) == 3


def test_buy_without_location_asks_where(client):
    body = ask(client, message="맑은바당 살 수 있어?")
    assert body["sellers"] == [] and "동네 이름" in body["reply"]


def test_unknown_question_shows_examples(client):
    body = ask(client, message="안녕하세요")
    assert body["intent"] is None and body["breweries"] == [] and len(body["suggestions"]) == 3


def test_answers_only_places_in_the_note_data(client):
    """어떤 질문에도 노트 자료에 없는 장소는 나오지 않습니다."""
    ids = known_place_ids()
    for message in ("성산 양조장", "중문 근처 술 파는 곳", "함덕에서 시음 예약", "오메기술 어디서 사요"):
        body = ask(client, message=message)
        for place in body["breweries"] + body["sellers"]:
            assert place["id"] in ids, place


def test_spacing_is_ignored_and_longer_name_wins():
    assert guide.find_drink("맑은 바당 어디서 사요") == "맑은바당"
    assert guide.find_drink("오메기 맑은술 양조장") == "오메기 맑은술"


def test_guide_rejects_bad_input(client):
    assert client.post("/note/guide", json={"message": ""}).status_code == 422
    assert client.post("/note/guide", json={"message": "가" * 201}).status_code == 422
    assert client.post("/note/guide", json={"message": "a", "lat": 120, "lng": 126}).status_code == 422
