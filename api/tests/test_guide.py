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


# ---------- AI(Gemini) 답 — 가짜 AI 로 검사 ----------
import json  # noqa: E402

import pytest  # noqa: E402

import main  # noqa: E402
from config import settings  # noqa: E402
from deps import get_guide_asker  # noqa: E402


class FakeGuideAi:
    """정해 둔 답을 돌려주고, 받은 글을 기억하는 가짜 AI."""

    def __init__(self, answer: dict | str | Exception):
        self.answer = answer
        self.prompts: list[str] = []

    def __call__(self, system: str, prompt: str):
        self.prompts.append(prompt)
        if isinstance(self.answer, Exception):
            raise self.answer
        text = self.answer if isinstance(self.answer, str) else json.dumps(self.answer, ensure_ascii=False)
        return text, {"ai_calls": 1, "tokens_in": 10, "tokens_out": 5, "tokens_total": 15}


@pytest.fixture
def fake_ai(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "server-key")

    def use(answer):
        fake = FakeGuideAi(answer)
        main.app.dependency_overrides[get_guide_asker] = lambda: fake
        return fake

    yield use
    main.app.dependency_overrides.pop(get_guide_asker, None)


def test_rule_mode_without_key(client):
    assert ask(client, message="니모메 어디야?")["mode"] == "rule"


def test_ai_answer_keeps_only_places_in_the_note(client, fake_ai):
    """AI 가 지어낸 가게(id)와 술 이름은 버리고, 자료에 있는 곳만 카드로 만듭니다."""
    fake_ai({
        "reply": "서귀포에서는 제주곶밭 곶밭마켓이 가까워요.",
        "drink": "없는술", "intent": "buy",
        "brewery_ids": ["jeju-badang", "made-up-brewery"],
        "seller_ids": ["gott-batt", "fake-mart", "winechanggo-main"],  # 와인창고는 추천 후보가 아님
        "suggestions": ["거기 체험도 돼?"],
    })
    body = ask(client, message="서귀포 쪽에서 선물용으로 살 만한 곳")
    assert body["mode"] == "ai" and body["drink"] is None
    assert [b["id"] for b in body["breweries"]] == ["jeju-badang"]
    assert [s["id"] for s in body["sellers"]] == ["gott-batt"]
    assert body["sellers"][0]["travel_min"] > 0 and body["origin"]["label"].startswith("서귀포")
    assert body["suggestions"] == ["거기 체험도 돼?"]


def test_ai_prompt_has_note_data_and_history_but_no_coordinates(client, fake_ai):
    fake = fake_ai({"reply": "네", "intent": None, "brewery_ids": [], "seller_ids": []})
    ask(client, message="거기 체험돼?", drink="맑은바당", lat=33.4567, lng=126.9123,
        history=[{"role": "user", "text": "맑은바당 어디서 만들어?"}, {"role": "bot", "text": "술도가 제주바당이에요."}])
    prompt = fake.prompts[0]
    assert "jeju-badang" in prompt and "travel_min" in prompt and "[지금 보던 술] 맑은바당" in prompt
    assert "사용자: 맑은바당 어디서 만들어?" in prompt
    assert "33.4567" not in prompt and "126.9123" not in prompt  # 좌표는 AI 에게 보내지 않음


def test_ai_origin_comes_from_user_words_not_ai(client, fake_ai):
    """출발점은 사용자가 앞에서 말한 동네. AI 가 붙인 동네(양조장이 있는 곳)는 쓰지 않습니다."""
    fake_ai({"reply": "수요일에 쉬어요.", "area": "구좌 · 월정리", "intent": "where", "brewery_ids": ["jeju-badang"]})
    body = ask(client, message="거기 무슨 요일에 쉬어?")
    assert body["origin"] is None and body["breweries"][0]["travel_min"] is None
    body = ask(client, message="거기 가는 데 얼마나 걸려?",
               history=[{"role": "user", "text": "애월에 묵는데 맑은바당 양조장 가고 싶어"}])
    assert body["origin"]["label"] == "애월" and body["breweries"][0]["travel_min"] > 0


def test_ai_buy_without_picked_shops_fills_nearest(client, fake_ai):
    fake_ai({"reply": "가까운 곳을 보여 드릴게요.", "intent": "buy", "brewery_ids": [], "seller_ids": []})
    body = ask(client, message="제주시 근처 전통주 파는 곳")
    assert body["mode"] == "ai" and len(body["sellers"]) == 3


@pytest.mark.parametrize("bad", [RuntimeError("AI 꺼짐"), "JSON 아님", {"reply": "", "intent": "buy"}])
def test_ai_failure_falls_back_to_rules(client, fake_ai, bad):
    fake_ai(bad)
    body = ask(client, message="니모메 만드는 양조장 어디야?")
    assert body["mode"] == "rule" and body["breweries"][0]["name"] == "제주샘주"


def test_history_is_limited(client):
    turns = [{"role": "user", "text": "a"}] * 7
    assert client.post("/note/guide", json={"message": "a", "history": turns}).status_code == 422


# ---------- 근처 관광지 ----------
def spot_ids() -> set[str]:
    from services import brewery_trip
    return {s["id"] for s in brewery_trip.trip_data()["spots"]}


def test_spots_near_place_selling_the_drink(client):
    """'오메기술 파는 곳 근처 관광지' — '파는'이 있어도 관광지를 묻는 것. 오메기술을 직접 파는 제주샘주 근처."""
    body = ask(client, message="오메기 술 파는 곳 근처 관광지 추천해줘")
    assert body["intent"] == "spots" and body["drink"] == "오메기술"
    assert body["breweries"][0]["name"] == "제주샘주" and len(body["spots"]) == 3
    assert all(s["id"] in spot_ids() and s["from_name"] == "제주샘주" for s in body["spots"])
    minutes = [s["travel_min"] for s in body["spots"]]
    assert minutes == sorted(minutes) and "살 수 있는 제주샘주" in body["reply"]


def test_spots_near_brewery_that_does_not_sell_says_brews(client):
    body = ask(client, message="연하 근처 볼거리")  # 이시보 양조장 — 직접 판다는 자료 없음
    assert body["intent"] == "spots" and "빚는 이시보 양조장" in body["reply"]


def test_spots_near_area_and_without_anchor(client):
    body = ask(client, message="애월 근처 볼거리")
    assert body["spots"][0]["from_name"] == "애월" and body["breweries"] == []
    body = ask(client, message="관광지 추천해줘")
    assert body["spots"] == [] and "어느 양조장이나 동네" in body["reply"]


def test_ai_spots_keep_only_note_spots_and_fill_when_missing(client, fake_ai):
    fake_ai({"reply": "곽지해수욕장이 가까워요.", "intent": "spots", "brewery_ids": ["jeju-saemju"],
             "spot_ids": ["gwakji-made-up", "fake-spot"]})
    body = ask(client, message="오메기술 파는 곳 근처 관광지")
    assert body["mode"] == "ai" and len(body["spots"]) == 3  # 지어낸 id 는 버리고 제주샘주 근처로 채움
    assert all(s["id"] in spot_ids() and s["from_name"] == "제주샘주" for s in body["spots"])


def test_ai_prompt_has_spots_and_nearby_spot_ids(client, fake_ai):
    fake = fake_ai({"reply": "네", "intent": None})
    ask(client, message="볼거리")
    assert '"spots"' in fake.prompts[0] and "nearby_spot_ids" in fake.prompts[0]


def test_ai_spot_time_is_from_nearest_place_in_answer(client, fake_ai):
    """양조장이 둘이면 관광지마다 가까운 양조장에서 잰 시간 (성읍민속마을은 제주샘주가 아니라 고소리술익는집에서)."""
    from services import brewery_trip
    seongeup = next(s["id"] for s in brewery_trip.trip_data()["spots"] if "성읍" in s["name"])
    fake_ai({"reply": "두 곳이 있어요.", "intent": "spots", "brewery_ids": ["jeju-saemju", "gosori"],
             "spot_ids": [seongeup]})
    spot = ask(client, message="오메기술 파는 곳 근처 관광지")["spots"][0]
    assert spot["from_name"] == "제주고소리술익는집" and spot["travel_min"] <= 15


def test_gps_outside_jeju_starts_from_airport(client):
    """육지(광주)에서 위치를 켜면 양조장 여행처럼 제주국제공항에서 잽니다('차로 355분' 같은 답 대신)."""
    body = ask(client, message="여기서 가까운 양조장 알려줘", lat=35.16, lng=126.85)
    assert body["origin"]["label"] == "제주국제공항"
    assert all(b["travel_min"] < 120 for b in body["breweries"])
    assert "제주 밖" in body["notice"]


def test_ai_knows_gps_origin_and_outside_jeju(client, fake_ai):
    """위치를 알면 AI 에게 '알고 있다'고 분명히 알려 줍니다. 제주 밖이면 공항에서 출발한다고 알려 줍니다."""
    fake = fake_ai({"reply": "백록주가가 가까워요.", "intent": "visit", "brewery_ids": []})
    body = ask(client, message="가장 가까운 양조장", lat=33.4996, lng=126.5312)
    assert "위치를 알고 있음" in fake.prompts[0] and "제주 밖" not in body["notice"]
    body = ask(client, message="가장 가까운 양조장", lat=35.16, lng=126.85)
    assert "제주국제공항" in fake.prompts[1] and "35.16" not in fake.prompts[1]
    assert body["origin"]["label"] == "제주국제공항" and "제주 밖" in body["notice"]
