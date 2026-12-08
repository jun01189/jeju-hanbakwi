"""홈 화면 '제주의 축제' 슬라이드(/note/festivals) — 지어내지 않기 · 출처 표기 · 번역."""

import pytest


def test_festivals_have_official_link_and_credited_photo(client):
    body = client.get("/note/festivals").json()
    assert len(body["festivals"]) >= 3 and body["note"] and body["source"]
    for festival in body["festivals"]:
        # 카드를 누르면 공식 안내로 가므로 https 주소여야 합니다
        assert festival["url"].startswith("https://")
        for key in ("name", "season", "period", "place", "summary"):
            assert festival[key]
        photo = festival["photo"]
        # CC 사진만: 위키미디어 공용 사진과 원본 쪽 주소, 라이선스가 적힌 출처 표기
        assert photo["src"].startswith("https://upload.wikimedia.org/")
        assert photo["source_url"].startswith("https://commons.wikimedia.org/wiki/File:")
        assert "CC" in photo["credit"] and photo["alt"]


def test_festival_ids_are_unique(client):
    ids = [f["id"] for f in client.get("/note/festivals").json()["festivals"]]
    assert len(ids) == len(set(ids))


def test_memo_field_is_not_sent(client):
    assert "_comment" not in client.get("/note/festivals").json()


def test_no_text_encourages_drinking(client):
    """축제 소개는 여행 정보라, 술을 권하는 말을 넣지 않습니다."""
    text = str(client.get("/note/festivals").json())
    for word in ("마셔", "마시", "한잔", "음주", "시음", "막걸리", "소주"):  # "술"은 "기술" 같은 낱말에도 있어 뺌
        assert word not in text


@pytest.mark.parametrize("lang", ["en", "zh"])
def test_festivals_are_translated_but_links_stay(client, lang):
    ko = client.get("/note/festivals").json()["festivals"]
    other = client.get(f"/note/festivals?lang={lang}").json()["festivals"]
    for a, b in zip(ko, other):
        assert a["name"] != b["name"] and a["summary"] != b["summary"]
        # 주소 · 사진 · 저작자 표기는 언어와 상관없이 그대로
        assert (a["url"], a["photo"]["src"], a["photo"]["credit"]) == (b["url"], b["photo"]["src"], b["photo"]["credit"])
