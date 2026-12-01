"""제주 전통주(/sool) — 자료 · 행사 상태 · 나만의 술 찾기."""

from datetime import date

from services.sool import event_status, rank_types


# ---------- 순수한 계산 ----------
def test_event_status_compares_last_day():
    today = date(2026, 12, 1)
    assert event_status("2026-11-15", today) == "ended"
    assert event_status("2026-12-01", today) == "upcoming"  # 마지막 날 당일은 아직 진행
    assert event_status(None, today) == "unknown"


def test_rank_types_same_taste_is_100():
    result = rank_types({"sweet": 1, "sour": 0, "aroma": 5, "body": 3})
    assert result[0]["id"] == "soju" and result[0]["match"] == 100


def test_rank_types_sorted_and_in_range():
    result = rank_types({"sweet": 5, "sour": 4, "aroma": 4, "body": 0})
    assert result[0]["id"] == "fruit"
    matches = [r["match"] for r in result]
    assert matches == sorted(matches, reverse=True)
    assert all(0 <= m <= 100 for m in matches)


# ---------- 주소 ----------
def test_guide_has_notice_definition_and_stories(client):
    body = client.get("/sool").json()
    assert "학습용" in body["notice"]["learning"]
    assert "운전" in body["notice"]["health"]
    assert [d["title"] for d in body["definition"]] == ["민속주", "지역특산주"]
    assert body["definition_source"]["url"].startswith("https://")
    assert len(body["kinds"]) == 4 and len(body["stories"]) >= 2


def test_events_carry_status_and_source(client):
    body = client.get("/sool/events").json()
    assert body and all(e["status"] in ("upcoming", "ended", "unknown") for e in body)
    assert all(e["source"]["label"] for e in body)


def test_places_unknown_address_stays_null(client):
    """모르는 주소는 지어내지 않고 null 로 둡니다."""
    shops = client.get("/sool/shops").json()
    breweries = client.get("/sool/breweries").json()
    assert shops and breweries
    tamra = next(b for b in breweries if b["id"] == "tamra-aragil")
    assert tamra["address"] is None and tamra["source"]["url"] is None


def test_finder_questions_and_ranking(client):
    questions = client.get("/sool/finder").json()["questions"]
    assert [q["key"] for q in questions] == ["sweet", "sour", "aroma", "body"]
    result = client.post("/sool/finder", json={"sweet": 5, "sour": 4, "aroma": 4, "body": 0}).json()
    assert result[0]["id"] == "fruit" and result[0]["match"] == 98


def test_finder_rejects_out_of_range(client):
    assert client.post("/sool/finder", json={"sweet": 6, "sour": 0, "aroma": 0, "body": 0}).status_code == 422
    assert client.post("/sool/finder", json={"sweet": 1}).status_code == 422
