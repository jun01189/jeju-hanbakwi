"""서버 자료 번역(?lang=en|zh). 번역표는 data/i18n/*.json, 바꾸는 일은 services/i18n.py."""

import pytest

from services import i18n, note, note_edits
from tools.i18n_strings import collect, missing

FOREIGN = [lang for lang in i18n.LANGS if lang != i18n.DEFAULT_LANG]


def test_translate_keeps_shape_and_value_fields(monkeypatch):
    monkeypatch.setattr(i18n, "table", lambda lang: {"동백": "Camellia", "상관없음": "Any", "니모메": "Nimome"})
    data = {"id": "동백", "title": "동백", "tags": ["동백", "모름"], "aroma": "상관없음", "drinks": ["니모메"], "n": 3}
    assert i18n.translate(data, "en") == {
        "id": "동백", "title": "Camellia", "tags": ["Camellia", "모름"],   # 번역표에 없는 글은 한국어 그대로
        "aroma": "상관없음", "drinks": ["니모메"], "n": 3,                   # 값으로 쓰는 칸 · 이름 목록은 그대로
    }
    assert data["title"] == "동백"  # 원래 자료는 건드리지 않음
    # 'drinks' 가 이름 목록이 아니라 술 자료(dict) 목록이면 그 안의 설명은 번역합니다
    assert i18n.translate({"drinks": [{"name": "니모메", "like": "동백"}]}, "en") == {"drinks": [{"name": "Nimome", "like": "Camellia"}]}


def test_unknown_or_missing_lang_is_korean(client):
    korean = client.get("/note").json()
    assert client.get("/note", params={"lang": "fr"}).json() == korean
    assert client.get("/note", params={"lang": "ko"}).json() == korean


@pytest.mark.parametrize("lang", FOREIGN)
def test_home_is_translated(client, lang):
    korean = client.get("/note").json()
    other = client.get("/note", params={"lang": lang}).json()
    assert other.keys() == korean.keys()
    assert other["notice"]["health"] != korean["notice"]["health"]
    assert other["hero"]["poem"] != korean["hero"]["poem"]


@pytest.mark.parametrize("lang", FOREIGN)
def test_every_visible_server_text_has_a_translation(client, lang):
    """새 자료를 넣고 번역을 빠뜨리면 여기서 걸립니다 → python -m tools.i18n_strings"""
    assert missing(collect(client), lang) == []


@pytest.mark.parametrize("lang", FOREIGN)
def test_drink_names_never_change(lang):
    """술 이름은 판매처 찾기 · 챗봇이 다시 받는 값이라 어느 언어에서도 원어 그대로여야 합니다."""
    names = {d["name"] for c in note.finder_data()["categories"] for d in c["drinks"]}
    names |= {p["name"] for p in note.load_data()["products"]}
    table = i18n.table(lang)
    assert {n: table[n] for n in names if table.get(n, n) != n} == {}


def test_taste_in_english_accepts_korean_values(client):
    """향의 결 · 도수 맞음 같은 값은 한국어 그대로 오가고(화면 사전이 번역), 설명 글만 바뀝니다."""
    body = {"sweet": 4, "sour": 2, "body": 2, "intensity": 2, "abv": 2, "aroma": "과일·꽃"}
    korean = client.post("/note/taste", json=body).json()
    english = client.post("/note/taste", params={"lang": "en"}, json=body).json()
    assert [d["name"] for d in english["drinks"]] == [d["name"] for d in korean["drinks"]]
    assert [d["abv_fit"] for d in english["drinks"]] == [d["abv_fit"] for d in korean["drinks"]]
    assert english["category"]["like"] != korean["category"]["like"]


def test_admin_edit_wins_in_every_language(client):
    """관리자가 고친 지역은 번역표에 없는 새 글이라, 어느 언어에서도 고친 그대로 보입니다."""
    shop_id = client.get("/note/shops/nearby").json()["picks"][0]["id"]
    note_edits.remember([{"section": "판매처", "item_id": shop_id, "field": "area", "value": "고친 지역 이름"}])
    for lang in i18n.LANGS:
        picks = client.get("/note/shops/nearby", params={"lang": lang}).json()["picks"]
        assert next(p for p in picks if p["id"] == shop_id)["area"] == "고친 지역 이름"


def test_guide_ai_answers_in_the_chosen_language():
    from services import guide_ai
    assert guide_ai.system_prompt("ko") == guide_ai.SYSTEM_PROMPT
    assert "영어" in guide_ai.system_prompt("en") and "중국어" in guide_ai.system_prompt("zh")


@pytest.mark.parametrize("text", ["breweries near Seogwipo?", "西归浦附近有酒厂吗？", "서귀포 근처 양조장"])
def test_guide_finds_area_in_any_language(text):
    """영어 · 중국어로 물어도 동네(출발점)를 알아듣습니다(data 의 guide.areas.words)."""
    from services import guide
    assert guide.find_area(text)["label"] == "서귀포 매일올레시장"


@pytest.mark.parametrize("lang", FOREIGN)
def test_place_names_keep_korean_with_a_gloss(client, lang):
    """양조장 · 가게 · 명소 이름은 '원어 (설명)' — 한국어가 앞에 남아 현지에서 찾을 수 있게."""
    plan = client.post("/note/brewery-trip", params={"lang": lang}, json={"where": "jeju-city", "purpose": "any", "drink": "any"}).json()
    korean = client.post("/note/brewery-trip", json={"where": "jeju-city", "purpose": "any", "drink": "any"}).json()
    assert plan["pick"]["place"]["name"].startswith(korean["pick"]["place"]["name"])
    assert plan["pick"]["place"]["name"] != korean["pick"]["place"]["name"]
