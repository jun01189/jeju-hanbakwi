"""제주 술 이야기 노트(/note) — 기획안의 다섯 메뉴와 지킬 원칙."""

from pathlib import Path

from services import note
from services import sellers as sellers_service

WEB_DRINKS = Path(__file__).resolve().parents[2] / "web" / "public" / "drinks"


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
    questions = " ".join(q["question"] for q in data["trip_quiz"])
    assert "얼마나 마시" not in questions
    labels = " ".join(a["label"] for a in data["wine_finder"]["axes"])
    assert "양" not in labels  # 마시는 양을 묻는 축은 없습니다
    text = note.DATA_FILE.read_text(encoding="utf-8")
    for banned in ("원샷", "한잔 더", "술술", "숙취", "몸에 좋은", "드라이브"):
        assert banned not in text


# ---------- ① 취향 찾기 (와인처럼) ----------
def test_taste_info_has_29_drinks_in_8_categories(client):
    body = client.get("/note/taste").json()
    assert len(body["categories"]) == 8
    drinks = [d for c in body["categories"] for d in c["drinks"]]
    assert len(drinks) == 29 and [d["no"] for d in drinks] == list(range(1, 30))
    assert all(c["drinks"] for c in body["categories"])  # 사진 없는 4종을 빼도 빈 분류는 없음
    assert [a["key"] for a in body["axes"]] == ["sweet", "sour", "body", "intensity"]
    assert len(body["abv_levels"]) == 5 and body["filters"]


def test_unknown_abv_stays_null_and_other_has_no_profile():
    """도수를 모르는 술은 지어내지 않고 null — 지금 29종은 모두 도수가 있고, 규칙은 남겨 둡니다."""
    cats = {c["id"]: c for c in note.finder_data()["categories"]}
    assert note.abv_gap(None, 13) is None and note.abv_fit_label(None, 13)
    assert cats["other"]["profile"] is None


def _top(client, **answer):
    return client.post("/note/taste", json=answer).json()


BASE = {"sweet": 2, "sour": 2, "body": 3, "intensity": 3, "aroma": "상관없음"}


def test_rule_each_category_wins_with_its_own_structure_at_any_abv():
    """규칙 1·3: 분류의 맛 구조를 그대로 고르면, 도수를 어떻게 골라도 그 분류가 나옵니다."""
    for category in note.finder_data()["categories"]:
        if not category["profile"]:
            continue
        for abv in range(1, 6):
            for aroma in ("상관없음", category["aroma"]):
                result = note.recommend_drinks({**category["profile"], "abv": abv, "aroma": aroma})
                assert result["category"]["id"] == category["id"], (category["id"], abv, aroma)


def test_rule_raising_one_axis_picks_its_category_regardless_of_abv():
    """기본값에서 한 가지만 5로 올리면, 도수와 상관없이 그 맛의 분류가 나옵니다. (예전 버그: 도수 '높게'면 증류주)"""
    expected = {"sweet": "sweet-fruit", "sour": "fresh-acid", "body": "smooth-full", "intensity": "fruit-spirit"}
    for axis, category_id in expected.items():
        for abv in range(1, 6):
            assert note.recommend_drinks({**BASE, axis: 5, "abv": abv})["category"]["id"] == category_id, (axis, abv)


def test_rule_aroma_type_steers_category():
    """규칙 2: 맛이 같아도 향의 결을 고르면 그 결의 분류로 갑니다."""
    expected = {"곡물·누룩": "grain-classic", "허브·약초·커피": "unique", "깔끔": "clean-dry"}
    for aroma, category_id in expected.items():
        assert note.recommend_drinks({**BASE, "abv": 3, "aroma": aroma})["category"]["id"] == category_id


def test_rule_drinks_of_best_category_come_first_sorted_by_abv(client):
    """가장 맞는 분류에서 두 가지가 먼저 — 도수가 가까운 순."""
    body = _top(client, **{**BASE, "sweet": 5, "abv": 1})
    best = body["category"]["id"]
    assert [d["category_id"] for d in body["drinks"][:2]] == [best, best]
    assert [d["name"] for d in body["drinks"][:2]] == ["니모메", "혼디주"]  # 11% · 12% — 낮게(8%)에 가까운 순(21% 바띠는 빠짐)
    assert body["drinks"][0]["abv_fit"] == "도수 딱 맞음"


def test_six_drinks_come_from_three_or_more_categories_without_same_name(client):
    """같은 분류가 먼저(가장 맞는 분류 세 가지까지), 다른 분류는 두 가지까지, 같은 이름은 한 번만 → 늘 세 분류 이상."""
    import itertools

    for sweet, sour, body_, intensity, abv in itertools.product((0, 3, 5), (0, 3, 5), (0, 3, 5), (0, 3, 5), (1, 3, 5)):
        result = note.recommend_drinks({"sweet": sweet, "sour": sour, "body": body_, "intensity": intensity, "abv": abv, "aroma": "상관없음"})
        cats = [d["category_id"] for d in result["drinks"]]
        names = [d["name"] for d in result["drinks"]]
        assert len(result["drinks"]) == 6 and len(set(names)) == 6
        best = result["category"]["id"]
        assert cats.count(best) <= note.BEST_PER_CATEGORY and len(set(cats)) >= 3
        assert all(cats.count(c) <= note.PER_CATEGORY for c in cats if c != best)
        # 같은 분류의 술은 다른 분류보다 앞에 모여 있음
        assert cats[: cats.count(best)] == [best] * cats.count(best)
        assert cats[0] == result["category"]["id"]  # 맛이 가장 맞는 분류가 언제나 첫째


def test_same_answer_same_result_and_close_abv_drinks_take_turns():
    """도수가 ±3% 안으로 비슷한 술은 같은 점수 — 고른 맛에 따라 돌아가며 앞에 서고, 같은 답이면 결과가 같습니다."""
    answer = {"sweet": 1, "sour": 1, "body": 4, "intensity": 5, "abv": 5, "aroma": "상관없음"}
    assert note.recommend_drinks(answer) == note.recommend_drinks(answer)
    seen = set()
    for body_ in range(6):
        for sweet in range(6):
            drinks = note.recommend_drinks({**answer, "body": body_, "sweet": sweet})["drinks"]
            seen |= {d["name"] for d in drinks if d["category_id"] == "unique"}
    assert {"제주낭만", "커피냑", "세우리"} <= seen  # 40% · 40% · 45% — 높게(42%)엔 모두 '딱 맞음'이라 번갈아 나옴


def test_rule_abv_reorders_within_category(client):
    low = _top(client, **{**BASE, "intensity": 5, "abv": 2})
    high = _top(client, **{**BASE, "intensity": 5, "abv": 5})
    assert low["category"]["id"] == high["category"]["id"] == "fruit-spirit"
    assert low["drinks"][0]["abv"] == 25 and high["drinks"][0]["abv"] == 40


def test_unknown_abv_goes_last_in_its_category(monkeypatch, client):
    """도수를 모르는 술이 생기면 그 분류의 맨 뒤 — 세 자리 가운데 마지막에 섭니다."""
    data = note.finder_data()
    cats = [{**c, "drinks": [{**d, "abv": None} if d["name"] == "연하" else d for d in c["drinks"]]} for c in data["categories"]]
    monkeypatch.setattr(note, "finder_data", lambda: {**data, "categories": cats})
    body = _top(client, **{**BASE, "body": 5, "sweet": 3, "abv": 3})
    names = [d["name"] for d in body["drinks"] if d["category_id"] == "smooth-full"]
    assert names == ["덕두도가 탁주", "덕두도가 약주", "연하"]


def test_other_category_is_never_recommended(client):
    for abv in range(1, 6):
        body = _top(client, sweet=3, sour=3, body=3, intensity=3, abv=abv)
        assert all(d["category_id"] != "other" for d in body["drinks"])
        assert all(r["id"] != "other" for r in body["ranking"])


def test_result_has_ranking_rule_and_six_drinks(client):
    body = _top(client, sweet=3, sour=1, body=4, intensity=1, abv=3)
    assert len(body["drinks"]) == 6 and len(body["ranking"]) == 7 and len(body["rule"]) == 3
    matches = [r["match"] for r in body["ranking"]]
    assert all(0 <= m <= 100 for m in matches) and body["category_match"] == matches[0]


def test_taste_rejects_out_of_range(client):
    assert client.post("/note/taste", json={"sweet": 6, "sour": 0, "body": 0, "intensity": 0, "abv": 1}).status_code == 422
    assert client.post("/note/taste", json={"sweet": 1, "sour": 0, "body": 0, "intensity": 0, "abv": 0}).status_code == 422


# ---------- ③ 판매처 ----------
def test_shops_official_is_empty_until_company_confirms(client):
    body = client.get("/note/shops").json()
    assert body["official"] == [] and "준비 중" in body["official_status"]
    assert "성인 인증" in body["online_notice"]
    assert "탐라아라길 판매처가 아닙니다" in body["reference_note"]
    assert all(shop["source"]["label"] for shop in body["reference"])


# ---------- ④ 양조장 ----------
def test_brewery_is_short_story_process_and_empty_video(client):
    body = client.get("/note/brewery").json()
    assert [w["word"] for w in body["name_story"]] == ["오메기", "고소리"]
    # 한 기업이 아니라 제주 증류주 역사 · 제주 양조장 전체의 이야기
    assert "탐라아라길" not in str(body)
    assert [t["era"] for t in body["timeline"]] == ["고려", "전통", "현재"]
    assert [s["step"] for s in body["process"]] == ["원료", "발효", "증류", "숙성", "병입"]
    assert body["about"]
    # 영상: 웹에 둔 파일(web/public/…)이면 그 파일이 실제로 있어야 함 (없으면 화면은 빈 칸)
    url = body["video"]["url"]
    assert body["video"]["title"]
    if url and url.startswith("/"):
        assert (Path(__file__).parents[2] / "web" / "public" / url.lstrip("/")).is_file()
    # 간략하게: 방문 정보 · 기업 정보 · 기획 제안 체험은 없음, 확인 안 된 설립 항목도 없음
    for gone in ("visit", "company", "company_source", "experiences", "fixed_notices"):
        assert gone not in body
    assert all("기업 확인" not in t["body"] for t in body["timeline"])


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


def test_category_photos_are_credited_and_marked_representative(client):
    """대표 이미지는 공개 라이선스 사진만 — 저작자 · 라이선스 · 원본 주소가 있고, 실제 제품 사진이 아니라고 밝힙니다."""
    body = client.get("/note/taste").json()
    assert "실제 사진이 아닙니다" in body["photo_note"]
    for category in body["categories"]:
        photo = category["photo"]
        if category["id"] == "other":
            assert photo is None
            continue
        assert photo["url"].startswith("https://upload.wikimedia.org/")
        assert "Wikimedia Commons" in photo["credit"] and any(lic in photo["credit"] for lic in ("CC0", "CC BY"))
        assert photo["source"].startswith("https://commons.wikimedia.org/wiki/File:") and photo["alt"]
    result = client.post("/note/taste", json={"sweet": 5, "sour": 2, "body": 2, "intensity": 4, "abv": 2}).json()
    assert result["category"]["photo"]["url"] and result["photo_note"]


def test_axes_are_named_by_both_ends(client):
    """맛 구조는 양 끝 말로 부릅니다: 드라이 ↔ 달콤 · 부드러운 ↔ 상큼한 · 가벼운 ↔ 묵직한 · 은은한 ↔ 강렬한"""
    axes = client.get("/note/taste").json()["axes"]
    assert [a["label"] for a in axes] == ["드라이 ↔ 달콤", "부드러운 ↔ 상큼한", "가벼운 ↔ 묵직한", "은은한 ↔ 강렬한"]
    assert all(a["label"] == f'{a["low"]} ↔ {a["high"]}' for a in axes)


def test_drink_photos_match_name_and_never_borrow_another_drink(client):
    """술 사진은 그 술 이름 · 도수와 맞는 더술닷컴 제품만. 사진을 못 찾은 4종(만다린 탁주 · 우도 땅콩 생전통주 · 한바당 · 신례명주 마일드)은 목록에서 뺐습니다."""
    body = client.get("/note/taste").json()
    drinks = [d for c in body["categories"] for d in c["drinks"]]
    with_photo = [d for d in drinks if d["photo"]]
    without = [d for d in drinks if not d["photo"]]
    assert len(with_photo) == 29 and without == []
    for d in with_photo:
        photo = d["photo"]
        assert photo["url"] == f'/drinks/{photo["product_id"]}.jpg'  # 웹에 저장한 복사본
        assert photo["product_url"].endswith(photo["product_id"])
        assert (WEB_DRINKS / f'{photo["product_id"]}.jpg').is_file(), photo["product_id"]  # 사진 파일이 실제로 있어야 함
        assert d["facts"] and d["facts"]["kind"] and d["facts"]["volume"]
        assert "더술닷컴" in photo["credit"] and d["maker"]
        # 더술닷컴 제품명에 우리 목록의 이름이 (띄어쓰기를 빼고) 들어 있어야 합니다
        assert d["name"].replace(" ", "") in photo["listed_name"].replace(" ", ""), (d["name"], photo["listed_name"])
    # 같은 이름이라도 도수가 다르면 다른 제품: 고소리술 29% 와 40%
    assert all(d["facts"] is None for d in without)
    gosori = {d["abv"]: d["photo"]["url"] for d in drinks if d["name"] == "고소리술"}
    assert gosori[29] != gosori[40]
    assert "더술닷컴" in body["drink_photo_note"]


def test_result_drink_carries_its_own_photo(client):
    result = client.post("/note/taste", json={"sweet": 5, "sour": 2, "body": 2, "intensity": 4, "abv": 2, "aroma": "과일·꽃"}).json()
    top = result["drinks"][0]
    assert top["name"] in ("혼디주", "니모메") and top["photo"]["url"] and top["maker"]
    assert result["drink_photo_note"]


# ---------- 제주 양조장 자료 (양조장 여행 · 판매처 양조장 직판이 함께 씀) ----------
def test_nearby_places_have_source_phone_and_coords_in_jeju():
    for place in note.nearby_data()["places"]:
        assert 33.1 < place["lat"] < 33.6 and 126.1 < place["lng"] < 127.0, place["id"]  # 제주 안
        # 출처는 대부분 더술닷컴, 판매 장소를 바로잡은 곳은 그 주소가 적힌 쪽(예: 곶밭마켓 → 와그)
        assert place["phone"] and place["source_url"].startswith("https://") and place["source_label"]
        assert place["precision"] in ("building", "road", "village")


def test_nearby_drinks_are_names_from_the_taste_list():
    """양조장마다 적은 술 이름은 취향 찾기 29종 목록에 있는 이름이어야 합니다(지어내지 않음)."""
    names = {d["name"] for c in note.finder_data()["categories"] for d in c["drinks"]}
    for place in note.nearby_data()["places"]:
        for drink in place["drinks"]:
            assert drink in names, (place["id"], drink)


# ---------- 술 사기: 취향 술을 내 위치 근처에서 살 수 있는 곳 (services/sellers.py) ----------
def nearby(client, **body):
    return client.post("/note/shops/nearby", json=body).json()


def test_sellers_are_thirty_shops_without_marts_or_bars(client):
    """판매처는 가게 26곳 + 직접 살 수 있는 양조장 4곳. 마트 · 술집은 넣지 않습니다."""
    info = client.get("/note/shops/nearby").json()
    assert len(info["start_points"]) >= 4
    assert "저장하지 않습니다" in info["privacy"] and info["notice"] and info["source_note"]
    sellers = sellers_service.all_sellers()
    assert len({s["id"] for s in sellers}) == 30
    for s in sellers:
        assert 33.1 < s["lat"] < 33.6 and 126.1 < s["lng"] < 127.0, s["id"]  # 제주 안
        assert s["kind"] in ("brewery", "sool", "bottle") and s["source"]["url"].startswith("https://")
        assert not any(word in s["name"] for word in ("마트", "편의점", "GS25", "CU ")), s["name"]


def test_sellers_cover_every_region():
    """지역별로 골고루 — 제주시 · 동부 · 서부 · 남부에 모두 판매처가 있어야 합니다."""
    areas = {s["area"].split(" · ")[0] for s in sellers_service.all_sellers()}
    assert {"제주시", "동부", "서부", "남부"} <= areas


def test_sellers_near_me_come_with_travel_and_reasons(client):
    body = nearby(client, lat=33.5104, lng=126.4914)  # 제주공항 근처, 기본 세 곳
    assert len(body["sellers"]) == 3 and body["total"] == 7 and body["outside_jeju"] is False
    for s in body["sellers"]:
        assert s["travel_min"] >= 5 and s["distance_km"] > 0 and s["reasons"]
    assert body["sellers"][0]["area"].startswith("제주시")


def test_taste_drink_brewery_comes_first_when_close_enough(client):
    """취향 결과에 '맑은바당'이 있으면, 성산 근처에서는 그 술을 빚는 술도가 제주바당이 맨 앞."""
    body = nearby(client, lat=33.458, lng=126.942, drinks=["맑은바당", "니모메"])
    first = body["sellers"][0]
    assert first["id"] == "jeju-badang" and first["matched"] == ["맑은바당"]
    assert first["reasons"][0].startswith("취향 술 맑은바당을 빚는 곳")  # 받침 있으면 '을'


def test_object_particle_follows_last_letter():
    assert sellers_service.object_particle("맑은바당") == "을"
    assert sellers_service.object_particle("니모메") == "를"


def test_only_jeju_sool_shops_and_breweries_are_recommended(client):
    """추천은 제주 전통주를 판다고 확인된 전통주 가게 · 양조장 직판 7곳만. 바틀샵 · 맥주 가게는 빼요."""
    info = client.get("/note/shops/nearby").json()
    assert info["total"] == 7 and len(info["picks"]) == 7
    assert {p["kind"] for p in info["picks"]} == {"sool", "brewery"}
    body = nearby(client, lat=33.25, lng=126.42, limit=10)  # 중문 — 바로 옆이 와인 가게여도
    assert len(body["sellers"]) == 7
    assert all(s["kind"] in ("sool", "brewery") and s["jeju_sool"] for s in body["sellers"])
    assert "bonbon" not in {s["id"] for s in body["sellers"]}  # 제주 술 확인 안 된 전통주 가게도 빼요


def test_dongmun_market_starts_with_sool_shop(client):
    body = nearby(client, lat=33.5126, lng=126.5287)  # 동문시장 앞
    assert body["sellers"][0]["kind"] in ("sool", "brewery")


def test_sellers_outside_jeju_is_flagged(client):
    body = nearby(client, lat=37.5665, lng=126.978, label="서울")
    assert body["outside_jeju"] is True and body["origin"]["label"] == "서울"


def test_sellers_reject_bad_input(client):
    assert client.post("/note/shops/nearby", json={"lat": 120, "lng": 126.5}).status_code == 422
    assert client.post("/note/shops/nearby", json={"lat": 33.5, "lng": 126.5, "limit": 0}).status_code == 422
    assert client.post("/note/shops/nearby", json={"lat": 33.5, "lng": 126.5, "drinks": ["a"] * 7}).status_code == 422




# ---------- 첫 화면: 제주 술의 세 갈래 ----------
def test_home_has_three_sool_kinds_with_dex_examples(client):
    body = client.get("/note").json()
    assert [k["name"] for k in body["sool_kinds"]] == ["탁주", "약주", "증류주"]
    assert "flowers" not in body
    dex = {d["name"] for c in client.get("/note/taste").json()["categories"] for d in c["drinks"]}
    # 예시 술은 지어내지 않고 도감에 있는 것만
    assert all(k["examples"] and set(k["examples"]) <= dex for k in body["sool_kinds"])
