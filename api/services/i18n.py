"""서버 자료(note.json 등)를 고른 언어로 바꿉니다. 웹 화면 문구는 웹의 사전(web/src/i18n)이 맡습니다.

- 번역은 미리 만들어 둔 data/i18n/<언어>.json — { "한국어 글": "번역 글" } 한 줄씩. 요청마다 AI 로 번역하지 않습니다(비용 · 속도 · 지어내기 방지).
- 응답 모양은 그대로 두고 글 칸만 바꿉니다. 사전에 없는 글은 한국어 그대로 둡니다(빠진 번역이 있어도 화면이 비지 않게).
- KEEP_KEYS 의 칸은 바꾸지 않습니다: 화면이 그 값을 다시 서버로 보내거나 값으로 비교하는 칸, 고유명사, 주소 · 사진.
- 관리자가 고친 값(note_edits)은 이미 자료에 덮어써진 뒤라, 사전에 없는 새 글이면 그대로(한국어) 보입니다.
"""

import json
from functools import lru_cache
from pathlib import Path

I18N_DIR = Path(__file__).parent.parent / "data" / "i18n"
LANGS = ("ko", "en", "zh")
DEFAULT_LANG = "ko"

KEEP_KEYS = frozenset({
    # 값으로 쓰는 칸 — 번역하면 서버로 되돌아온 값을 알아듣지 못하거나 화면 비교가 틀어짐
    "id", "value", "key", "code", "status", "start_date", "end_date", "aroma", "aroma_types", "abv_fit", "series", "drink",
    # 고유명사 목록(술 · 회사 이름)은 원어 그대로. 'name' 칸은 분류 이름처럼 번역할 것도 있어 막지 않고,
    # 술 · 양조장 · 가게 · 명소 이름은 번역표에 원어를 그대로 적어 둡니다(테스트가 술 이름이 바뀌지 않는지 확인)
    "drinks", "examples", "items", "listed_name", "maker", "from_name", "category_id",
    # 길 찾기 · 전화에 그대로 써야 하는 칸, 사진 · 출처
    "address", "phone", "url", "source_url", "photo", "src", "image", "credit", "license", "author",
    # 챗봇: AI 가 이미 그 언어로 쓴 답
    "reply", "suggestions",
})


def kept(key: str | None, item) -> bool:
    """그대로 둘 값인지. 'drinks' 처럼 이름 목록인 칸도 안에 자료(dict)가 들어 있으면 그 안은 번역합니다."""
    if key not in KEEP_KEYS or isinstance(item, dict):
        return False
    return not (isinstance(item, list) and any(isinstance(x, dict) for x in item))


def normalize(lang: str | None) -> str:
    return lang if lang in LANGS else DEFAULT_LANG


@lru_cache(maxsize=len(LANGS))
def table(lang: str) -> dict[str, str]:
    """언어 하나의 번역표. 한국어나 파일이 없으면 빈 표(= 모두 한국어 그대로)."""
    path = I18N_DIR / f"{lang}.json"
    if lang == DEFAULT_LANG or not path.exists():
        return {}
    return {ko: text for ko, text in json.loads(path.read_text(encoding="utf-8")).items() if text}


def translate(value, lang: str | None):
    """응답(dict · list · 글)을 받아 같은 모양으로, 글만 바꾼 새 값을 돌려줍니다. 원래 자료는 건드리지 않습니다."""
    words = table(normalize(lang))
    if not words:
        return value

    def walk(item, key: str | None):
        if kept(key, item):
            return item
        if isinstance(item, str):
            return words.get(item, item)
        if isinstance(item, list):
            return [walk(x, key) for x in item]
        if isinstance(item, dict):
            return {k: walk(v, k) for k, v in item.items()}
        return item

    return walk(value, None)
