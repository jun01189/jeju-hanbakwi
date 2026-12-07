"""관리자가 고친 노트 자료(DB note_edits 표)를 파일 자료(note.json) 위에 덮어씁니다.

운영 서버는 note.json 을 바꿀 수 없어서, 고친 칸만 DB 에 적고 읽을 때 겹칩니다.
- 고칠 수 있는 칸은 FIELDS 에 정해 둔 것만. 값은 validate 가 검사합니다(전화번호 모양, 제주 좌표 …).
- DB 를 매번 묻지 않도록 CACHE_SECONDS 동안 기억합니다. 이 서버에서 고치면 바로 새로 읽습니다.
- DB 가 없거나 표가 없으면 고친 것 없이 파일 자료 그대로 씁니다(사이트가 죽지 않게).
"""

import copy
import json
import logging
import re
import time

log = logging.getLogger("note_edits")

CACHE_SECONDS = 60

# 구역 → note.json 안의 자리
SECTION_PATH = {
    "양조장": ("shops", "nearby", "places"),
    "판매처": ("shops", "sellers", "places"),
    "명소": ("brewery_trip", "spots"),
}

# 구역마다 고칠 수 있는 칸과 화면 이름.
# phone_checked: 카카오맵에도 번호가 없다고 확인한 표시(사이트에는 안 보임). 있으면 '전화번호 없음'을 손볼 곳에서 뺍니다.
FIELDS = {
    "양조장": {"phone": "전화번호", "phone_checked": "전화번호 확인", "address": "주소", "area": "지역", "lat": "위도", "lng": "경도"},
    "판매처": {"phone": "전화번호", "phone_checked": "전화번호 확인", "address": "주소", "area": "지역", "note": "소개",
            "lat": "위도", "lng": "경도"},
    "명소": {"area": "지역", "intro": "소개", "lat": "위도", "lng": "경도"},
}
TEXT_LIMIT = {"phone_checked": 60, "address": 120, "area": 30, "note": 120, "intro": 200}
LAT = (33.0, 33.65)   # admin_overview 의 '제주 안' 네모와 같음
LNG = (126.1, 127.0)


def items(data: dict, section: str) -> list[dict]:
    place = data
    for key in SECTION_PATH[section]:
        place = place[key]
    return place


def find(data: dict, section: str, item_id: str) -> dict | None:
    if section not in SECTION_PATH:
        return None
    return next((item for item in items(data, section) if item.get("id") == item_id), None)


def normalize_phone(text: str) -> str:
    """'0647991234' · '064 799 1234' → '064-799-1234'. 모양이 틀리면 ValueError."""
    digits = re.sub(r"\D", "", text)
    if not digits.startswith("0") or not 9 <= len(digits) <= 12:
        raise ValueError("전화번호는 0으로 시작하는 9~12자리 숫자여야 해요. (예: 064-799-1234)")
    head = 2 if digits.startswith("02") else 4 if digits[:4] in ("0502", "0503", "0504", "0505", "0506", "0507", "0508") else 3
    rest = digits[head:]
    middle = len(rest) - 4
    return f"{digits[:head]}-{rest[:middle]}-{rest[middle:]}"


def validate(section: str, field: str, value) -> str | float:
    """고칠 값을 검사하고 저장할 모양으로 바꿉니다. 틀리면 ValueError(사람이 읽는 문장)."""
    if field not in FIELDS.get(section, {}):
        raise ValueError(f"{section}의 '{field}' 칸은 고칠 수 없어요.")
    if field == "phone":
        return normalize_phone(str(value))
    if field in ("lat", "lng"):
        try:
            number = float(value)
        except (TypeError, ValueError):
            raise ValueError("좌표는 숫자로 적어 주세요. (예: 33.4996)") from None
        low, high = LAT if field == "lat" else LNG
        if not low <= number <= high:
            raise ValueError(f"{FIELDS[section][field]}가 제주 범위({low} ~ {high}) 밖이에요.")
        return round(number, 6)
    text = str(value).strip()
    if not text:
        raise ValueError("빈 값으로는 고칠 수 없어요. 원래대로 돌리려면 '되돌리기'를 눌러 주세요.")
    if len(text) > TEXT_LIMIT[field]:
        raise ValueError(f"{FIELDS[section][field]}는 {TEXT_LIMIT[field]}자까지예요.")
    return text


def apply(data: dict, edits: list[dict]) -> dict:
    """파일 자료를 복사해 고친 칸을 덮어씁니다. 자료에 없는 곳 · 칸은 건너뜁니다."""
    if not edits:
        return data
    merged = copy.deepcopy(data)
    for edit in edits:
        item = find(merged, edit["section"], edit["item_id"])
        if item is not None and edit["field"] in FIELDS.get(edit["section"], {}):
            item[edit["field"]] = edit["value"]
    return merged


# ---------------------------------------------------------------- 기억(캐시)

_cache: dict = {"edits": [], "at": None, "key": None, "merged": None}


def _load_from_db() -> list[dict]:
    from repo import get_repo   # 여기서 불러야 note.py ↔ repo.py 가 서로 부르지 않습니다

    try:
        return get_repo().list_note_edits()
    except RuntimeError:
        return []   # DB 설정이 없음(로컬 · 테스트)
    except Exception as error:  # 표가 아직 없거나 DB 가 잠깐 안 됨 → 고친 것 없이
        log.warning("고친 노트 자료를 읽지 못했습니다(005_note_edits.sql 실행 여부 확인): %s", type(error).__name__)
        return []


def current(load=_load_from_db) -> list[dict]:
    now = time.monotonic()
    if _cache["at"] is None or now - _cache["at"] > CACHE_SECONDS:
        _cache["edits"], _cache["at"] = load(), now
    return _cache["edits"]


def remember(edits: list[dict]) -> None:
    """이 서버에서 고친 직후: 기다리지 않고 바로 새 값을 씁니다."""
    _cache.update(edits=edits, at=time.monotonic())


def reset() -> None:
    _cache.update(edits=[], at=None, key=None, merged=None)


def merged(base: dict) -> dict:
    """note.load_data() 가 부릅니다. 고친 것이 같으면 앞서 만든 결과를 다시 씁니다."""
    edits = current()
    if not edits:
        return base
    key = json.dumps(edits, sort_keys=True, ensure_ascii=False, default=str)
    if _cache["key"] != key:
        _cache["key"], _cache["merged"] = key, apply(base, edits)
    return _cache["merged"]


# ---------------------------------------------------------------- 관리자 주소가 쓰는 일

def describe(section: str, item_id: str, field: str, value, updated_at: str | None = None) -> dict | None:
    """화면에 보여 줄 한 줄: 어느 곳의 어느 칸이 원래 무엇에서 무엇으로. 자료에 없는 곳이면 None."""
    from services import note   # note.py 가 이 파일을 부르므로 여기서 부릅니다

    original = find(note.file_data(), section, item_id)
    if original is None or field not in FIELDS.get(section, {}):
        return None
    return {"section": section, "id": item_id, "name": original.get("name", item_id), "field": field,
            "field_label": FIELDS[section][field], "original": original.get(field), "value": value,
            "updated_at": updated_at}


NO_TABLE = "고친 자료를 DB 에서 다루지 못했어요. Supabase 에 005_note_edits.sql 을 실행했는지 확인해 주세요."


class EditStoreError(RuntimeError):
    """DB(note_edits 표)를 읽거나 쓰지 못함 — 주소는 503 으로 알립니다."""


def _db(run):
    try:
        return run()
    except Exception as error:
        log.warning("note_edits 표를 다루지 못했습니다: %s", type(error).__name__)
        raise EditStoreError(NO_TABLE) from None


def list_edits(repo) -> list[dict]:
    rows = _db(repo.list_note_edits)
    remember(rows)
    described = (describe(r["section"], r["item_id"], r["field"], r["value"], r.get("updated_at")) for r in rows)
    return [row for row in described if row]


def save(repo, section: str, item_id: str, field: str, value, user_id: str) -> dict:
    """검사 → 저장 → 이 서버의 기억을 바로 새로. 틀리면 ValueError, 없는 곳이면 LookupError."""
    from services import note

    if find(note.file_data(), section, item_id) is None:
        raise LookupError("자료에 없는 곳이에요.")
    clean = validate(section, field, value)
    _db(lambda: repo.save_note_edit(section, item_id, field, clean, user_id))
    remember(_db(repo.list_note_edits))
    return describe(section, item_id, field, clean)


def revert(repo, section: str, item_id: str, field: str) -> None:
    _db(lambda: repo.delete_note_edit(section, item_id, field))
    remember(_db(repo.list_note_edits))


def edited_fields(section: str, item_id: str) -> list[str]:
    return [e["field"] for e in current() if e["section"] == section and e["item_id"] == item_id]
