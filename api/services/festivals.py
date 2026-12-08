"""홈 화면 '제주의 축제' 슬라이드 자료(data/festivals.json)를 읽고, 지금 열리거나 다가오는 축제만 골라 줍니다.

자료는 사람이 공식 안내를 보고 적어 둔 것이라, 서버는 날짜로 거르고 순서만 맞춥니다(외부 호출 없음).
"""

import json
from datetime import date
from functools import lru_cache
from pathlib import Path

DATA_FILE = Path(__file__).parent.parent / "data" / "festivals.json"


@lru_cache(maxsize=1)
def load_data() -> dict:
    """'_comment' 처럼 밑줄로 시작하는 칸은 자료를 고치는 사람을 위한 메모라 응답에서 뺍니다."""
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return {key: value for key, value in data.items() if not key.startswith("_")}


def festival_status(festival: dict, today: date) -> str | None:
    """'now'(열리는 중) · 'upcoming'(예정) · None(끝남 — 보여 주지 않음)."""
    if date.fromisoformat(festival["end_date"]) < today:
        return None
    return "now" if date.fromisoformat(festival["start_date"]) <= today else "upcoming"


def current_festivals(today: date) -> dict:
    """끝난 축제는 빼고, 시작이 빠른 순으로. 각 축제에 status 를 붙입니다(화면의 '진행 중 · 예정' 표시)."""
    data = load_data()
    picked = []
    for festival in data["festivals"]:
        status = festival_status(festival, today)
        if status:
            picked.append({**festival, "status": status})
    picked.sort(key=lambda f: (f["start_date"], f["end_date"]))
    return {**data, "festivals": picked}
