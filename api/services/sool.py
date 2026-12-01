"""제주 전통주 화면(/sool)이 하는 일.

자료는 data/sool.json 에 있습니다(공개 자료로 확인한 값만). 여기에는 DB 를 부르지 않는 순수한 계산만 둡니다.
  - 행사 진행 상태: 오늘 날짜와 마지막 날을 비교 (화면이 미리 만들어져도 상태가 낡지 않게 서버가 계산)
  - 나만의 술 찾기: 고른 맛(0~5)과 술 종류의 일반적인 맛 경향 사이의 거리로 일치율 계산
"""

import json
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

DATA_FILE = Path(__file__).parent.parent / "data" / "sool.json"
KST = timezone(timedelta(hours=9))
TASTE_KEYS = ("sweet", "sour", "aroma", "body")
MAX_DISTANCE = len(TASTE_KEYS) * 5**2  # 모든 항목이 0 과 5 로 가장 멀 때


@lru_cache(maxsize=1)
def load_data() -> dict:
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def today_kst() -> date:
    return datetime.now(KST).date()


def event_status(end_date: str | None, today: date) -> str:
    """마지막 날이 오늘보다 앞이면 종료. 마지막 날 당일은 아직 진행으로 봅니다. 날짜를 모르면 unknown."""
    if not end_date:
        return "unknown"
    return "ended" if date.fromisoformat(end_date) < today else "upcoming"


def events(today: date) -> list[dict]:
    return [{**event, "status": event_status(event["end_date"], today)} for event in load_data()["events"]]


def taste_distance(a: dict, b: dict) -> int:
    return sum((a[key] - b[key]) ** 2 for key in TASTE_KEYS)


def rank_types(answer: dict) -> list[dict]:
    """고른 맛과 가까운 순서로 술 종류를 돌려줍니다. match 는 0~100 일치율입니다."""
    ranked = [
        {**kind, "match": round((1 - taste_distance(answer, kind["taste"]) / MAX_DISTANCE) * 100)}
        for kind in load_data()["finder"]["types"]
    ]
    return sorted(ranked, key=lambda kind: kind["match"], reverse=True)
