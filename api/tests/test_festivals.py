"""홈 화면 '제주의 축제' 슬라이드(/note/festivals) — 지금 · 다가오는 축제만, 지어내지 않기 · 출처 표기 · 번역."""

from datetime import date

import pytest

from services import festivals

# 사진은 공개 라이선스만: CC(CC0 포함) · 공공누리 1유형 · 퍼블릭 도메인
OPEN_LICENSES = ("CC", "공공누리 제1유형", "Public domain")


def test_festivals_have_official_link_and_credited_photo(client):
    body = client.get("/note/festivals").json()
    assert body["note"] and body["source"]
    for festival in body["festivals"]:
        # 카드를 누르면 공식 안내로 가므로 https 주소여야 합니다
        assert festival["url"].startswith("https://")
        for key in ("name", "period", "place", "summary"):
            assert festival[key]
        assert festival["status"] in ("now", "upcoming")
        photo = festival["photo"]
        assert photo["src"].startswith("https://upload.wikimedia.org/")
        assert photo["source_url"].startswith("https://commons.wikimedia.org/wiki/File:")
        assert any(name in photo["credit"] for name in OPEN_LICENSES) and photo["alt"]


def test_data_dates_are_in_order_and_ids_unique():
    items = festivals.load_data()["festivals"]
    assert len({f["id"] for f in items}) == len(items)
    for f in items:
        assert date.fromisoformat(f["start_date"]) <= date.fromisoformat(f["end_date"])


def test_ended_festivals_are_left_out_and_status_is_by_today():
    items = festivals.load_data()["festivals"]
    first_end = min(date.fromisoformat(f["end_date"]) for f in items)
    # 가장 먼저 끝나는 축제의 다음 날에는 그 축제가 빠집니다
    later = festivals.current_festivals(date.fromordinal(first_end.toordinal() + 1))["festivals"]
    assert len(later) < len(items)
    assert all(date.fromisoformat(f["end_date"]) > first_end for f in later)
    # 가장 늦게 끝나는 날이 지나면 하나도 남지 않습니다(화면은 '없음' 안내)
    last_end = max(date.fromisoformat(f["end_date"]) for f in items)
    assert festivals.current_festivals(date.fromordinal(last_end.toordinal() + 1))["festivals"] == []


def test_status_now_or_upcoming():
    festival = {"start_date": "2026-12-12", "end_date": "2026-12-13"}
    assert festivals.festival_status(festival, date(2026, 12, 8)) == "upcoming"
    assert festivals.festival_status(festival, date(2026, 12, 12)) == "now"
    assert festivals.festival_status(festival, date(2026, 12, 13)) == "now"
    assert festivals.festival_status(festival, date(2026, 12, 14)) is None


def test_sorted_by_start_date():
    items = festivals.current_festivals(date(2026, 12, 1))["festivals"]
    assert [f["start_date"] for f in items] == sorted(f["start_date"] for f in items)


def test_memo_field_is_not_sent(client):
    assert "_comment" not in client.get("/note/festivals").json()


def test_no_text_encourages_drinking():
    """축제 소개는 여행 정보라, 술을 권하는 말을 넣지 않습니다."""
    text = str(festivals.load_data())
    for word in ("마셔", "마시", "한잔", "음주", "시음", "막걸리", "소주", "와인"):  # "술"은 "기술" 같은 낱말에도 있어 뺌
        assert word not in text


@pytest.mark.parametrize("lang", ["en", "zh"])
def test_festivals_are_translated_but_values_stay(lang):
    from services import i18n

    ko = festivals.current_festivals(date(2026, 12, 1))["festivals"]
    other = i18n.translate(festivals.current_festivals(date(2026, 12, 1)), lang)["festivals"]
    for a, b in zip(ko, other):
        assert a["name"] != b["name"] and a["summary"] != b["summary"] and a["period"] != b["period"]
        # 주소 · 사진 · 저작자 표기 · 날짜 · 상태 값은 언어와 상관없이 그대로
        for key in ("url", "start_date", "end_date", "status"):
            assert a[key] == b[key]
        assert (a["photo"]["src"], a["photo"]["credit"]) == (b["photo"]["src"], b["photo"]["credit"])
