"""「제주 술 이야기 노트」가 하는 일. 자료는 data/note.json (기획안을 따름).

DB 를 부르지 않는 순수한 계산만 둡니다. 여행 코스에 붙일 관광지는 주소(routers/note.py)가 DB 에서 받아 넘겨줍니다.
  - 취향 찾기: 와인처럼 단맛 · 산미 · 바디감 · 향의 강도 · 도수를 높낮이로 골라, 제주 전통주 33종과 맛 구조를 비교합니다
  - 여행 추천: 여행 스타일 · 계절이 맞는 코스를 고르고, 정류장을 DB 관광지와 이어 붙입니다
"""

import json
from functools import lru_cache
from pathlib import Path

DATA_FILE = Path(__file__).parent.parent / "data" / "note.json"


@lru_cache(maxsize=1)
def load_data() -> dict:
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


# ---------- 제품 ----------
def product_summary(product: dict) -> dict:
    return {key: product[key] for key in ("id", "series", "name", "tags", "poem", "headline")}


def product_detail(product: dict) -> dict:
    """기업 확인 전인 칸(도수 · 원료 · 맛 수치 …)은 null 로 채워 돌려줍니다. 화면은 '[기업 확인 중]'으로 보여 줍니다."""
    return {**load_data()["product_fields"], **product}


def find_product(product_id: str) -> dict | None:
    return next((p for p in load_data()["products"] if p["id"] == product_id), None)


# ---------- 취향 찾기 (와인처럼 맛 구조로) ----------
# 규칙 (data/note.json 의 wine_finder.rule 과 같음)
#   1. 맛 구조(단맛 · 산미 · 바디감 · 향의 강도, 각 0~5)가 가장 가까운 취향 분류를 먼저 고릅니다.
#   2. 향의 결을 골랐다면 결이 다른 분류는 뒤로 밀립니다.
#   3. 분류 안에서 술은 원하는 도수에 가까운 순서. 도수는 분류를 바꾸지 않고, 맛이 거의 같은 분류끼리만 순서를 가릅니다.
# (예전에는 도수를 술마다 25% 로 섞어 계산해, '도수 높게'만 고르면 산미 · 바디감과 상관없이 증류주가 나왔습니다.)
TASTE_AXES = ("sweet", "sour", "body", "intensity")
MAX_TASTE_DISTANCE = len(TASTE_AXES) * 5**2
AROMA_MISMATCH = 0.15  # 향의 결이 다르면 맛 구조 일치율에서 빼는 몫
ABV_TIE_BREAK = 0.03  # 도수 범위와의 거리 — 맛 구조가 거의 같은 분류끼리만 순서를 바꿀 만큼 작게
ABV_SPAN = 35  # 이만큼(%) 차이 나면 도수가 '가장 먼' 것으로 봄


def finder_data() -> dict:
    return load_data()["wine_finder"]


def abv_target(level: int) -> int:
    return next(item["target"] for item in finder_data()["abv_levels"] if item["level"] == level)


def taste_match(profile: dict, answer: dict, category_aroma: str | None) -> float:
    """맛 구조 일치율(0~1). 향의 결이 다르면 조금 깎습니다."""
    distance = sum((answer[key] - profile[key]) ** 2 for key in TASTE_AXES) / MAX_TASTE_DISTANCE
    wanted = answer.get("aroma") or "상관없음"
    penalty = 0 if wanted in ("상관없음", category_aroma) else AROMA_MISMATCH
    return max(0.0, 1 - distance - penalty)


def abv_gap(abv: int | None, target: int) -> float | None:
    return None if abv is None else min(abs(abv - target) / ABV_SPAN, 1)


def abv_fit_label(abv: int | None, target: int) -> str:
    if abv is None:
        return "도수 미확인"
    diff = abs(abv - target)
    return "도수 딱 맞음" if diff <= 3 else "도수 가까움" if diff <= 8 else "도수 차이 있음"


def category_range_gap(category: dict, target: int) -> float:
    """분류에 속한 술들의 도수 범위와 원하는 도수 사이 거리(0~1). 범위 안이면 0."""
    known = [d["abv"] for d in category["drinks"] if d["abv"] is not None]
    if not known:
        return 0.5
    low, high = min(known), max(known)
    return 0.0 if low <= target <= high else min(min(abs(target - low), abs(target - high)) / ABV_SPAN, 1)


def rank_categories(answer: dict) -> list[dict]:
    target = abv_target(answer["abv"])
    ranked = []
    for category in finder_data()["categories"]:
        if not category["profile"]:
            continue  # 맛 정보가 없는 기타 분류는 추천에서 뺍니다
        match = taste_match(category["profile"], answer, category["aroma"])
        ranked.append({"category": category, "match": match, "order": match - ABV_TIE_BREAK * category_range_gap(category, target)})
    ranked.sort(key=lambda r: -r["order"])
    return ranked


def recommend_drinks(answer: dict, limit: int = 6) -> dict:
    """가장 잘 맞는 분류의 술을 도수가 가까운 순으로 먼저, 모자라면 다음 분류에서 채웁니다."""
    target = abv_target(answer["abv"])
    ranked = rank_categories(answer)
    drinks = []
    for rank, item in enumerate(ranked):
        category = item["category"]
        in_category = sorted(
            category["drinks"],
            key=lambda d: (abv_gap(d["abv"], target) is None, abv_gap(d["abv"], target) or 0, d["no"]),
        )
        for drink in in_category:
            drinks.append({
                **drink,
                "category_id": category["id"],
                "category_name": category["name"],
                "category_rank": rank + 1,
                "match": round(item["match"] * 100),  # 맛 구조 일치율(분류 기준)
                "abv_fit": abv_fit_label(drink["abv"], target),
            })
    best = ranked[0]["category"]
    return {
        "category": {key: best.get(key) for key in ("id", "name", "like", "profile", "aroma", "photo")},
        "category_match": round(ranked[0]["match"] * 100),
        "ranking": [{"id": r["category"]["id"], "name": r["category"]["name"], "match": round(r["match"] * 100)} for r in ranked],
        "drinks": drinks[:limit],
        "rule": finder_data()["rule"],
        "note": finder_data()["note"],
        "photo_note": finder_data()["photo_note"],
        "drink_photo_note": finder_data()["drink_photo_note"],
    }


# ---------- 여행 추천 ----------
def course_score(course: dict, answer: dict) -> int:
    score = 0
    if answer.get("style") in course["styles"]:
        score += 2
    if answer.get("season") in course["seasons"]:
        score += 1
    return score


def course_stops(course: dict, season: str | None) -> list[dict]:
    """정류장 목록. 꽃길 코스는 계절에 맞는 꽃 명소를 앞에 붙입니다."""
    stops = list(course["stops"])
    if "season_stops" in course and season in course["season_stops"]:
        stops = [course["season_stops"][season], *stops]
    return stops


def stop_titles(courses: list[dict], season: str | None) -> list[str]:
    return [stop["spot"] for course in courses for stop in course_stops(course, season) if stop.get("spot")]


def attach_spots(course: dict, season: str | None, spots_by_title: dict[str, dict]) -> dict:
    """정류장의 이름을 DB 관광지와 이어 붙입니다. DB 에 없는 이름은 지어내지 않고 이름만 둡니다."""
    stops = []
    for stop in course_stops(course, season):
        spot = spots_by_title.get(stop.get("spot") or "")
        stops.append({
            "name": spot["title"] if spot else stop.get("name") or stop.get("spot"),
            "note": stop["note"],
            "spot": spot,  # DB 에 있으면 사진 · 좌표 · 주소가 함께 갑니다
        })
    keys = ("id", "title", "ip", "poem", "jeju_word", "products", "duration")
    return {**{key: course[key] for key in keys}, "stops": stops}


def rank_courses(answer: dict) -> list[dict]:
    courses = load_data()["courses"]
    return sorted(courses, key=lambda c: course_score(c, answer), reverse=True)


def find_course(course_id: str) -> dict | None:
    return next((c for c in load_data()["courses"] if c["id"] == course_id), None)


# ---------- 어디서 사나요: 내 위치에서 가까운 제주 양조장 ----------
# 거리는 직선거리(services/nearby.py 의 하버사인). 위치는 정확도(building · road · village)를 함께 돌려줘 화면이 '대략'을 밝히게 합니다.
BREWERY_PHOTO_FILE = Path(__file__).parent.parent / "data" / "brewery_photos.json"


def brewery_photos() -> dict:
    """양조장 id → TourAPI 대표 사진(tools/sync_brewery_photos.py 가 미리 받아 둔 것). 파일이 없으면 빈 사전."""
    if not BREWERY_PHOTO_FILE.exists():
        return {}
    return json.loads(BREWERY_PHOTO_FILE.read_text(encoding="utf-8"))


def nearby_data() -> dict:
    """양조장 목록 — 사진이 있는 곳은 photo 를, 없는 곳은 None 을 붙입니다(화면은 None 이면 로드뷰)."""
    data = load_data()["shops"]["nearby"]
    photos = brewery_photos()
    data["places"] = [{**p, "photo": photos.get(p["id"])} for p in data["places"]]
    return data


def drink_photos(names: list[str]) -> list[dict]:
    """양조장이 빚는 술 이름 → 취향 찾기 33종에 이미 있는 제품 사진(같은 이름 · 같은 도수로 확인한 복사본).
    사진을 새로 모으지 않고 이미 이름을 맞춰 둔 사진만 다시 써서, 술 이름과 다른 사진이 붙지 않게 합니다."""
    by_name = {d["name"]: d for c in finder_data()["categories"] for d in c["drinks"]}
    photos = []
    for name in names:
        drink = by_name.get(name)
        if drink and drink.get("photo"):
            photos.append({"name": name, "url": drink["photo"]["url"], "credit": drink["photo"]["credit"], "product_url": drink["photo"]["product_url"]})
    return photos


def nearby_shops(lat: float, lng: float, limit: int = 5, origin_label: str | None = None) -> dict:
    from services.nearby import distance_km  # 이미 테스트된 거리 계산을 그대로 씁니다

    data = nearby_data()
    center = data["jeju_center"]
    outside = distance_km(lat, lng, center["lat"], center["lng"]) > data["outside_km"]
    ranked = sorted(
        (
            {**place, "distance_km": round(distance_km(lat, lng, place["lat"], place["lng"]), 1), "photos": drink_photos(place["drinks"])}
            for place in data["places"]
        ),
        key=lambda p: (p["distance_km"], p["name"]),
    )
    return {
        "origin": {"lat": lat, "lng": lng, "label": origin_label},
        "outside_jeju": outside,
        "places": ranked[:limit],
        "total": len(ranked),
        "precision_labels": data["precision_labels"],
        "notice": data["notice"],
    }
