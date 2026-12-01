"""제주 술 이야기 노트(/note) — 기획안의 다섯 메뉴와 지킬 원칙."""

from services import note


# ---------- 기획안 원칙: 기업 확인 전 값은 지어내지 않는다 ----------
def test_products_are_the_seven_from_the_video(client):
    body = client.get("/note/products").json()
    assert len(body) == 7
    assert [p["series"] for p in body].count("꽃술") == 3
    assert [p["series"] for p in body].count("푸드페어링") == 4


def test_product_detail_keeps_unconfirmed_fields_null(client):
    body = client.get("/note/products/flower-yuchae").json()
    assert body["name"] == "꽃술 · 유채꽃" and body["poem"]
    for key in ("kind", "abv", "ingredients", "origin", "volume", "pairing", "checked_at"):
        assert body[key] is None
    assert all(v is None for v in body["taste"].values())


def test_unknown_product_is_404(client):
    assert client.get("/note/products/nope").status_code == 404


def test_food_pairing_products_do_not_claim_a_food(client):
    """흑돈주 ↔ 흑돼지 처럼 제품명으로 짝을 추측하지 않습니다."""
    for product in note.load_data()["products"]:
        if product["series"] == "푸드페어링":
            assert "기업 확인" in product["story"]


def test_no_drinking_amount_question_and_no_banned_words():
    data = note.load_data()
    questions = " ".join(q["question"] for q in data["taste_quiz"] + data["trip_quiz"])
    assert "얼마나 마시" not in questions
    text = note.DATA_FILE.read_text(encoding="utf-8")
    for banned in ("원샷", "한잔 더", "술술", "숙취", "몸에 좋은", "드라이브"):
        assert banned not in text


# ---------- ① 취향 찾기 ----------
def test_taste_spring_flower_picks_yuchae(client):
    body = client.post("/note/taste", json={"season": "봄", "food": "꽃과 풍경", "situation": "선물용", "story": "자연"}).json()
    assert body["results"][0]["id"] == "flower-yuchae"
    assert body["headline"] == "유채꽃 들판의 봄"
    assert "유채꽃 들판의 봄" in body["message"]


def test_taste_food_picks_pairing_series(client):
    body = client.post("/note/taste", json={"season": "여름", "food": "제주 음식", "situation": "식사 자리", "story": "사람"}).json()
    assert body["results"][0]["series"] == "푸드페어링"
    assert 1 <= len(body["results"]) <= 2


def test_taste_rejects_unknown_answer(client):
    assert client.post("/note/taste", json={"season": "장마", "food": "제주 음식", "situation": "선물용", "story": "신화"}).status_code == 422


# ---------- ③ 판매처 ----------
def test_shops_official_is_empty_until_company_confirms(client):
    body = client.get("/note/shops").json()
    assert body["official"] == [] and "준비 중" in body["official_status"]
    assert "성인 인증" in body["online_notice"]
    assert "탐라아라길 판매처가 아닙니다" in body["reference_note"]
    assert all(shop["source"]["label"] for shop in body["reference"])


# ---------- ④ 양조장 ----------
def test_brewery_has_story_process_and_fixed_notices(client):
    body = client.get("/note/brewery").json()
    assert [w["word"] for w in body["name_story"]] == ["탐라", "아락"]
    assert [s["step"] for s in body["process"]] == ["원료", "발효", "증류", "숙성", "병입"]
    assert body["visit"]["hours"] is None
    assert any("성인" in n for n in body["fixed_notices"]) and any("대중교통" in n for n in body["fixed_notices"])


# ---------- ⑤ 여행 추천 ----------
def test_trip_nature_winter_gets_nature_course_with_db_spots(client):
    body = client.post("/note/trip", json={"style": "자연", "companion": "친구", "season": "겨울"}).json()
    assert body["best"]["id"] in ("oreum", "flowers")
    assert body["tip"] and "대중교통" in body["notice"]
    assert len(body["others"]) == 4


def test_trip_stops_link_only_to_db_spots(client):
    body = client.post("/note/trip", json={"style": "문화·역사", "companion": "혼자", "season": "봄"}).json()
    course = body["best"]
    assert course["id"] in ("seolmundae", "yeongju")
    named = [s for s in course["stops"] if s["spot"]]
    assert named, "DB 관광지와 이어진 정류장이 있어야 합니다"
    for stop in named:
        assert stop["spot"]["lat"] and stop["name"] == stop["spot"]["title"]
    # 양조장은 DB 관광지가 아니므로 이름만 있고 spot 은 비어 있습니다
    assert any(s["spot"] is None and "양조장" in s["name"] for s in course["stops"])


def test_flower_course_adds_season_stop(client):
    spring = client.get("/note/courses/flowers?season=봄").json()
    assert spring["stops"][0]["name"] == "서귀포유채꽃축제" and spring["stops"][0]["spot"]
    autumn = client.get("/note/courses/flowers?season=가을").json()
    assert autumn["stops"][0]["spot"] is None  # DB 에 없는 메밀꽃 명소는 지어내지 않음


def test_unknown_course_is_404(client):
    assert client.get("/note/courses/nope").status_code == 404


def test_trip_still_works_without_db(client, repo, monkeypatch):
    """DB 에 닿지 못해도 코스는 돌려주고, 정류장에는 사진 · 좌표를 붙이지 않습니다."""
    def broken(titles):
        raise RuntimeError("DB 없음")

    monkeypatch.setattr(repo, "list_by_titles", broken)
    response = client.post("/note/trip", json={"style": "자연", "companion": "친구", "season": "봄"})
    assert response.status_code == 200
    body = response.json()
    assert body["best"]["stops"] and all(stop["spot"] is None for stop in body["best"]["stops"])


def test_trip_works_when_db_is_not_configured(client):
    """DB 설정(SUPABASE_URL)이 아예 없을 때도 코스를 돌려줍니다. (배포 직후 DB 연결 전)"""
    import main
    from deps import get_optional_repo

    main.app.dependency_overrides[get_optional_repo] = lambda: None
    try:
        body = client.post("/note/trip", json={"style": "문화·역사", "companion": "혼자", "season": "겨울"}).json()
        assert body["best"]["id"] in ("seolmundae", "yeongju")
        assert all(stop["spot"] is None for stop in body["best"]["stops"])
    finally:
        main.app.dependency_overrides.pop(get_optional_repo)


def test_get_optional_repo_returns_none_without_settings():
    """conftest 가 Supabase 설정을 비워 두므로, 진짜 함수는 None 을 돌려줘야 합니다."""
    from deps import get_optional_repo

    assert get_optional_repo() is None
