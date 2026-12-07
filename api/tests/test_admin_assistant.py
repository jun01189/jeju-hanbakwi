"""관리자가 노트 자료를 고치기(note_edits)와 AI 도우미(/admin/assistant)."""

import json

import pytest

import main
from config import settings
from deps import get_admin_asker, get_place_search
from services import admin_assistant, place_lookup
from services import note_edits
from tests.conftest import ADMIN, ALICE


def seller(client, seller_id):
    """판매처 찾기 · 술길 안내가 쓰는 판매처 자료(services/sellers) 그대로."""
    from services import sellers
    return next(p for p in sellers.sellers_data()["places"] if p["id"] == seller_id)


# ---------------------------------------------------------------- 값 검사

def test_validate_cleans_values():
    assert note_edits.validate("판매처", "phone", "0647991234") == "064-799-1234"
    assert note_edits.validate("판매처", "phone", "010 1234 5678") == "010-1234-5678"
    assert note_edits.validate("판매처", "phone", "0507-1419-3023") == "0507-1419-3023"
    assert note_edits.validate("명소", "lat", "33.4996") == 33.4996
    for section, field, value in [("판매처", "phone", "123"), ("명소", "lat", 37.5), ("명소", "phone", "064-799-1234"),
                                  ("판매처", "name", "새 이름"), ("판매처", "note", "  ")]:
        with pytest.raises(ValueError):
            note_edits.validate(section, field, value)


# ---------------------------------------------------------------- 고치기 · 되돌리기

def test_note_edit_routes_are_admin_only(client, login):
    body = {"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-123-4567"}
    assert client.post("/admin/note-edits", json=body).status_code == 401
    login(ALICE)
    assert client.post("/admin/note-edits", json=body).status_code == 403
    assert client.get("/admin/note-edits").status_code == 403


def test_admin_edit_shows_on_site_and_can_be_reverted(client, login, repo):
    login(ADMIN)
    assert seller(client, "pickpick")["phone"] is None
    saved = client.post("/admin/note-edits", json={"section": "판매처", "id": "pickpick", "field": "phone", "value": "0641234567"})
    assert saved.status_code == 200
    assert saved.json()["value"] == "064-123-4567" and saved.json()["original"] is None and saved.json()["name"] == "픽픽"

    # 사이트(판매처 찾기)와 관리자 목록에 바로 보입니다
    assert seller(client, "pickpick")["phone"] == "064-123-4567"
    place = next(p for p in client.get("/admin/places").json()["items"] if p["id"] == "pickpick")
    assert place["edited"] == ["phone"] and "전화번호 없음" not in place["problems"]
    assert [e["id"] for e in client.get("/admin/note-edits").json()] == ["pickpick"]

    # 되돌리면 note.json 의 원래 값
    params = {"section": "판매처", "id": "pickpick", "field": "phone"}
    assert client.delete("/admin/note-edits", params=params).status_code == 204
    assert seller(client, "pickpick")["phone"] is None and repo.note_edits == []


def test_admin_edit_rejects_bad_values(client, login):
    login(ADMIN)
    bad = client.post("/admin/note-edits", json={"section": "판매처", "id": "pickpick", "field": "phone", "value": "12"})
    assert bad.status_code == 422 and "전화번호" in bad.json()["detail"]
    assert client.post("/admin/note-edits", json={"section": "판매처", "id": "없는곳", "field": "phone", "value": "064-123-4567"}).status_code == 404
    assert client.post("/admin/note-edits", json={"section": "명소", "id": "yongduam", "field": "lat", "value": 37.5}).status_code == 422


# ---------------------------------------------------------------- AI 도우미

def fake_ai(edits, reply="아래 '적용'을 누르면 바뀌어요."):
    def ask(system, prompt):
        assert "admin@example.com" not in prompt   # 개인정보는 AI 에게 보내지 않음
        return json.dumps({"reply": reply, "edits": edits, "suggestions": ["다른 곳도 볼까요?"]}, ensure_ascii=False), {}
    return ask


def test_assistant_without_key_says_so(client, login):
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "손볼 곳 알려 줘"}).json()
    assert body["mode"] == "rule" and "GEMINI_API_KEY" in body["reply"] and body["edits"] == []


def test_assistant_proposes_but_does_not_save(client, login, repo, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai(
        [{"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-760-1234"}])
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "픽픽 전화번호 064-760-1234 추가해 줘"}).json()
    assert body["mode"] == "ai"
    assert body["edits"] == [{"section": "판매처", "id": "pickpick", "name": "픽픽", "field": "phone",
                              "field_label": "전화번호", "current": None, "value": "064-760-1234", "source": None}]
    assert repo.note_edits == []   # 관리자가 '적용'을 누르기 전에는 저장하지 않음


def test_assistant_drops_invented_values_and_unknown_places(client, login, monkeypatch):
    """관리자가 알려 주지 않은 전화번호(AI 가 지어낸 값)와 자료에 없는 곳은 서버가 뺍니다.
    지어낸 전화번호 대신 카카오맵에서 찾아보는데, 여기서는 카카오 키가 없어 그 까닭만 알립니다."""
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai([
        {"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-999-0000"},
        {"section": "판매처", "id": "fake-shop", "field": "phone", "value": "064-111-2222"},
        {"section": "판매처", "id": "nangman", "field": "note", "value": "선물용 와인을 골라 주는 작은 가게"},
    ])
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "전화번호 없는 곳 채워 줘"}).json()
    assert [(e["id"], e["field"]) for e in body["edits"]] == [("nangman", "note")]
    assert "064-999-0000" not in str(body["edits"])
    assert any("KAKAO_REST_API_KEY" in n for n in body["notices"])
    assert any("자료에 없는 곳" in n for n in body["notices"])


def test_assistant_uses_values_from_earlier_turns(client, login, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai(
        [{"section": "명소", "id": "yongduam", "field": "lat", "value": 33.5162}])
    login(ADMIN)
    history = [{"role": "user", "text": "용두암 위도는 33.5162 야"}, {"role": "bot", "text": "어느 칸을 고칠까요?"}]
    body = client.post("/admin/assistant", json={"message": "그걸로 고쳐 줘", "history": history}).json()
    assert body["edits"][0]["value"] == 33.5162


def test_edit_routes_explain_missing_table(client, login, repo, monkeypatch):
    """DB 에 note_edits 표가 아직 없으면 500 대신 무엇을 하면 되는지 알려 줍니다."""
    def broken(*args, **kwargs):
        raise Exception("relation note_edits does not exist")
    monkeypatch.setattr(repo, "list_note_edits", broken)
    monkeypatch.setattr(repo, "save_note_edit", broken)
    login(ADMIN)
    listed = client.get("/admin/note-edits")
    assert listed.status_code == 503 and "005_note_edits.sql" in listed.json()["detail"]
    saved = client.post("/admin/note-edits", json={"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-123-4567"})
    assert saved.status_code == 503


# ---------------------------------------------------------------- 카카오맵에서 전화번호 찾아오기

def fake_kakao(documents):
    calls = []
    def search(query, lat, lng):
        calls.append(query)
        return documents
    search.calls = calls
    return search


PICKPICK_ON_KAKAO = {"id": "1384280670", "place_name": "픽픽", "phone": "064-787-0000", "x": "126.83555", "y": "33.32749",
                     "place_url": "http://place.map.kakao.com/1384280670"}


def test_find_phone_matches_same_place_only():
    place = {"name": "픽픽", "lat": 33.32749, "lng": 126.83555, "kakao_url": "https://place.map.kakao.com/1384280670"}
    found = place_lookup.find_phone(place, search=fake_kakao([PICKPICK_ON_KAKAO]))
    assert found["phone"] == "064-787-0000" and "카카오맵" in found["source"]["label"]
    # 이름은 같아도 멀리 떨어진 다른 가게는 고르지 않습니다
    far = {**PICKPICK_ON_KAKAO, "id": "1", "x": "126.5", "y": "33.5"}
    assert place_lookup.find_phone({**place, "kakao_url": None}, search=fake_kakao([far]))["phone"] is None
    # 카카오맵에도 번호가 없으면 그렇다고 알립니다
    empty = place_lookup.find_phone(place, search=fake_kakao([{**PICKPICK_ON_KAKAO, "phone": ""}]))
    assert empty["phone"] is None and "카카오맵에도" in empty["message"]


def test_assistant_fetches_phone_from_kakao(client, login, repo, monkeypatch):
    """'전화번호 찾아 줘' → AI 가 lookups 로 곳을 고르고, 서버가 카카오맵에서 번호를 찾아 출처와 함께 제안합니다."""
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    def ask(system, prompt):
        return json.dumps({"reply": "카카오맵에서 찾아본 결과를 아래에 보여 드려요.", "edits": [],
                           "lookups": [{"section": "판매처", "id": "pickpick"}], "suggestions": []}, ensure_ascii=False), {}
    search = fake_kakao([PICKPICK_ON_KAKAO])
    main.app.dependency_overrides[get_admin_asker] = lambda: ask
    main.app.dependency_overrides[get_place_search] = lambda: search
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "픽픽 전화번호 찾아서 넣어 줘"}).json()
    assert search.calls == ["픽픽"]
    assert body["edits"] == [{"section": "판매처", "id": "pickpick", "name": "픽픽", "field": "phone", "field_label": "전화번호",
                              "current": None, "value": "064-787-0000",
                              "source": {"label": "카카오맵 · 픽픽", "url": "http://place.map.kakao.com/1384280670"}}]
    assert repo.note_edits == []   # 찾아와도 '적용' 전에는 저장하지 않음


def test_assistant_replaces_invented_phone_with_kakao_lookup(client, login, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai(
        [{"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-999-0000"}])
    main.app.dependency_overrides[get_place_search] = lambda: fake_kakao([PICKPICK_ON_KAKAO])
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "픽픽 번호 채워 줘"}).json()
    assert [e["value"] for e in body["edits"]] == ["064-787-0000"]


def test_kakao_key_with_korean_letters_gives_reason_not_crash(monkeypatch):
    """키에 한글이 섞이면 요청 머리글을 못 만들어 서버가 500 으로 멈췄습니다. 이제 까닭을 알려 줍니다."""
    from config import settings
    monkeypatch.setattr(settings, "kakao_rest_api_key", "값은abc123")
    with pytest.raises(place_lookup.LookupUnavailable, match="영문 · 숫자가 아닌"):
        place_lookup.search_kakao("픽픽", 33.3, 126.8)
    found, notices = admin_assistant.lookup_phones([("판매처", "pickpick")])
    assert found == [] and "영문 · 숫자가 아닌" in notices[0]


def test_no_phone_on_kakao_is_proposed_and_removed_from_problems(client, login, repo, monkeypatch):
    """카카오맵에 같은 가게는 있는데 번호가 없으면 '확인함'을 제안하고, 적용하면 손볼 곳 건수에서 빠집니다."""
    import copy
    from services import note
    # note.json 의 픽픽은 이미 확인 표시가 있어서, 표시가 없던 때의 자료로 시험합니다
    data = copy.deepcopy(note.file_data())
    next(p for p in data["shops"]["sellers"]["places"] if p["id"] == "pickpick").pop("phone_checked")
    monkeypatch.setattr(note, "file_data", lambda: data)
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    def ask(system, prompt):
        return json.dumps({"reply": "카카오맵에서 찾아본 결과를 아래에 보여 드려요.", "edits": [],
                           "lookups": [{"section": "판매처", "id": "pickpick"}], "suggestions": []}, ensure_ascii=False), {}
    main.app.dependency_overrides[get_admin_asker] = lambda: ask
    main.app.dependency_overrides[get_place_search] = lambda: fake_kakao([{**PICKPICK_ON_KAKAO, "phone": ""}])
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "픽픽 전화번호 찾아 줘"}).json()
    assert [(e["field"], e["value"]) for e in body["edits"]] == [("phone_checked", "카카오맵에도 없음")]
    assert "손볼 곳 건수에서 빠져요" in body["notices"][0] and repo.note_edits == []

    def pickpick():
        return next(p for p in client.get("/admin/places").json()["items"] if p["id"] == "pickpick")
    before = client.get("/admin/overview").json()
    assert "전화번호 없음" in pickpick()["problems"]
    edit = body["edits"][0]
    assert client.post("/admin/note-edits", json={k: edit[k] for k in ("section", "id", "field", "value")}).status_code == 200
    assert "전화번호 없음" not in pickpick()["problems"] and pickpick()["edited"] == ["phone_checked"]
    assert len(client.get("/admin/overview").json()["issues"]) == len(before["issues"]) - 1
    assert seller(client, "pickpick")["phone"] is None   # 사이트의 번호는 그대로(지어내지 않음)

    # 이미 확인한 곳은 다시 제안하지 않음
    again = client.post("/admin/assistant", json={"message": "픽픽 전화번호 찾아 줘"}).json()
    assert again["edits"] == []


def test_ai_cannot_propose_phone_checked_itself(client, login, monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai(
        [{"section": "판매처", "id": "pickpick", "field": "phone_checked", "value": "없음"}])
    login(ADMIN)
    assert client.post("/admin/assistant", json={"message": "픽픽 번호 없음으로 해 줘"}).json()["edits"] == []


def test_places_checked_on_kakao_are_not_problems(client, login):
    """카카오맵에도 번호가 없다고 확인한 네 곳(note.json phone_checked)은 손볼 곳에 '전화번호 없음'이 없습니다."""
    login(ADMIN)
    items = {p["id"]: p for p in client.get("/admin/places").json()["items"]}
    for pid in ("bangbang", "nangman", "pickpick", "wine-outlet-sagye"):
        assert "전화번호 없음" not in items[pid]["problems"]
    assert not [i for i in client.get("/admin/overview").json()["issues"] if i["problem"] == "전화번호 없음"]
