"""홈 화면 '제주의 축제' 슬라이드 자료(data/festivals.json)를 읽습니다.

자료는 사람이 공식 안내를 보고 적어 둔 것이라, 서버는 읽어서 돌려주기만 합니다(계산 · 외부 호출 없음).
"""

import json
from functools import lru_cache
from pathlib import Path

DATA_FILE = Path(__file__).parent.parent / "data" / "festivals.json"


@lru_cache(maxsize=1)
def load_data() -> dict:
    """'_comment' 처럼 밑줄로 시작하는 칸은 자료를 고치는 사람을 위한 메모라 응답에서 뺍니다."""
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return {key: value for key, value in data.items() if not key.startswith("_")}
