"""관리자 상태판: 노트 자료(data/note.json)의 수와 '손봐야 할 곳'을 모아 보여 줍니다.

DB 없이도 동작합니다 — 지금 운영 서버는 DB 없이 note.json 만으로 돌기 때문입니다.
점검 규칙을 더하려면 아래 CHECKS 에 함수 하나를 더하면 됩니다. (상태판 화면은 고치지 않아도 됨)
"""

from collections.abc import Callable, Iterable

from services import note, note_edits

# 제주 본섬 · 우도 · 가파도가 들어가는 넉넉한 네모. 이 밖이면 좌표를 잘못 적은 것으로 봅니다.
JEJU_LAT = (33.0, 33.65)
JEJU_LNG = (126.1, 127.0)


def outside_jeju(lat: float | None, lng: float | None) -> bool:
    if lat is None or lng is None:
        return False  # 좌표가 없는 것은 따로 '좌표 없음'으로 알립니다
    return not (JEJU_LAT[0] <= lat <= JEJU_LAT[1] and JEJU_LNG[0] <= lng <= JEJU_LNG[1])


def issue(section: str, item_id: str, name: str, problem: str) -> dict:
    return {"section": section, "item_id": item_id, "name": name, "problem": problem}


# ---------------------------------------------------------------- 자료 꺼내기

def drinks(data: dict) -> list[dict]:
    return [drink for category in data["wine_finder"]["categories"] for drink in category.get("drinks", [])]


def breweries(data: dict) -> list[dict]:
    return data["shops"]["nearby"]["places"]


def shops(data: dict) -> list[dict]:
    return data["shops"]["sellers"]["places"]


def spots(data: dict) -> list[dict]:
    return data["brewery_trip"]["spots"]


# ---------------------------------------------------------------- 점검 규칙 (하나에 함수 하나)

def check_drinks(data: dict) -> Iterable[dict]:
    for drink in drinks(data):
        if not drink.get("photo"):
            yield issue("술", drink["id"], drink["name"], "사진 없음")
        elif not drink["photo"].get("credit"):
            yield issue("술", drink["id"], drink["name"], "사진 출처 없음")
        if drink.get("abv") is None:
            yield issue("술", drink["id"], drink["name"], "도수 없음")


def check_places(section: str, places: list[dict]) -> Iterable[dict]:
    for place in places:
        name, item_id = place.get("name", "?"), place.get("id", "?")
        if not place.get("phone") and not place.get("phone_checked"):   # 카카오맵에도 없다고 확인한 곳은 뺌
            yield issue(section, item_id, name, "전화번호 없음")
        if place.get("lat") is None or place.get("lng") is None:
            yield issue(section, item_id, name, "좌표 없음")
        elif outside_jeju(place["lat"], place["lng"]):
            yield issue(section, item_id, name, "좌표가 제주 밖")


def check_spots(data: dict) -> Iterable[dict]:
    for spot in spots(data):
        photo = spot.get("photo") or {}
        if not photo.get("url"):
            yield issue("명소", spot["id"], spot["name"], "사진 없음")
        elif not (photo.get("credit") and photo.get("license")):
            yield issue("명소", spot["id"], spot["name"], "사진 출처 · 라이선스 없음")
        if outside_jeju(spot.get("lat"), spot.get("lng")):
            yield issue("명소", spot["id"], spot["name"], "좌표가 제주 밖")


CHECKS: list[Callable[[dict], Iterable[dict]]] = [
    check_drinks,
    lambda data: check_places("양조장", breweries(data)),
    lambda data: check_places("판매처", shops(data)),
    check_spots,
]


# ---------------------------------------------------------------- 상태판 한 장

def counts(data: dict) -> list[dict]:
    return [
        {"label": "제주 술", "value": len(drinks(data))},
        {"label": "양조장", "value": len(breweries(data))},
        {"label": "판매처", "value": len(shops(data))},
        {"label": "근처 명소", "value": len(spots(data))},
        {"label": "여행 코스", "value": len(data["courses"])},
    ]


def overview(data: dict | None = None) -> dict:
    data = data or note.load_data()
    issues = [found for check in CHECKS for found in check(data)]
    return {"counts": counts(data), "issues": issues}


# ---------------------------------------------------------------- 양조장 · 명소 목록 (관리자 '양조장 · 명소' 구역)
# 사이트에 실제로 보이는 장소(note.json)를 한 모양으로 펼칩니다. 고치기는 note.json 을 고쳐 다시 배포합니다.

def describe(section: str, item: dict) -> str:
    """목록에 보일 한 줄 설명: 양조장은 대표 술, 판매처는 메모, 명소는 소개."""
    if section == "양조장":
        return "대표 술: " + ", ".join(item.get("drinks") or []) if item.get("drinks") else ""
    return item.get("note") or item.get("intro") or ""


PLACE_SECTIONS: list[tuple[str, Callable[[dict], list[dict]]]] = [
    ("양조장", breweries),
    ("판매처", shops),
    ("명소", spots),
]


def places(data: dict | None = None) -> dict:
    data = data or note.load_data()
    problems: dict[tuple[str, str], list[str]] = {}
    for check in CHECKS:
        for found in check(data):
            problems.setdefault((found["section"], found["item_id"]), []).append(found["problem"])
    items = []
    for section, get in PLACE_SECTIONS:
        for item in get(data):
            photo = item.get("photo") or {}
            items.append({
                "section": section,
                "id": item.get("id", "?"),
                "name": item.get("name", "?"),
                "area": item.get("area") or "",
                "address": item.get("address") or "",
                "phone": item.get("phone") or "",
                "lat": item.get("lat"),
                "lng": item.get("lng"),
                "description": describe(section, item),
                "photo_url": photo.get("url"),
                "photo_credit": photo.get("credit"),
                "problems": problems.get((section, item.get("id", "?")), []),
                "edited": note_edits.edited_fields(section, item.get("id", "?")),   # 관리자가 고친 칸
            })
    counts = [{"label": section, "value": len(get(data))} for section, get in PLACE_SECTIONS]
    return {"counts": counts, "items": items}
