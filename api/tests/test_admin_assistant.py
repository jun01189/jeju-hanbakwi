"""관리자가 노트 자료를 고치기(note_edits)와 AI 도우미(/admin/assistant)."""

import json

import pytest

import main
from config import settings
from deps import get_admin_asker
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
                              "field_label": "전화번호", "current": None, "value": "064-760-1234"}]
    assert repo.note_edits == []   # 관리자가 '적용'을 누르기 전에는 저장하지 않음


def test_assistant_drops_invented_values_and_unknown_places(client, login, monkeypatch):
    """관리자가 알려 주지 않은 전화번호(AI 가 지어낸 값)와 자료에 없는 곳은 서버가 뺍니다."""
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    main.app.dependency_overrides[get_admin_asker] = lambda: fake_ai([
        {"section": "판매처", "id": "pickpick", "field": "phone", "value": "064-999-0000"},
        {"section": "판매처", "id": "fake-shop", "field": "phone", "value": "064-111-2222"},
        {"section": "판매처", "id": "nangman", "field": "note", "value": "선물용 와인을 골라 주는 작은 가게"},
    ])
    login(ADMIN)
    body = client.post("/admin/assistant", json={"message": "전화번호 없는 곳 채워 줘"}).json()
    assert [(e["id"], e["field"]) for e in body["edits"]] == [("nangman", "note")]
    assert any("알려 준 값만" in n for n in body["notices"])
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
