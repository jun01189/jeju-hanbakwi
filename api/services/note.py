"""「제주 술 이야기 노트」가 하는 일. 자료는 data/note.json (기획안을 따름).

DB 를 부르지 않는 순수한 계산만 둡니다. 여행 코스에 붙일 관광지는 주소(routers/note.py)가 DB 에서 받아 넘겨줍니다.
  - 취향 찾기: 와인처럼 단맛 · 산미 · 바디감 · 향의 강도 · 도수를 높낮이로 골라, 제주 전통주 29종과 맛 구조를 비교합니다
  - 여행 추천: 여행 스타일 · 계절이 맞는 코스를 고르고, 정류장을 DB 관광지와 이어 붙입니다
"""

import json
from functools import lru_cache
from pathlib import Path

from services import note_edits

DATA_FILE = Path(__file__).parent.parent / "data" / "note.json"


@lru_cache(maxsize=1)
def file_data() -> dict:
    """note.json 그대로(고치기 전). 관리자 화면에서 '원래 값'을 보여 줄 때도 씁니다."""
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def load_data() -> dict:
    """사이트가 쓰는 자료: note.json 위에 관리자가 고친 칸(DB note_edits)을 덮어쓴 것."""
    return note_edits.merged(file_data())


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
#   3. 술마다 '분류의 맛 구조 점수 − 원하는 도수와의 거리'로 점수를 매깁니다. 가장 맞는 분류의 술이 먼저(도수가 가까운 순).
#   4. 비슷한 술만 나오지 않게 한 분류에서 2가지까지, 같은 이름은 한 번만 골라 여섯 가지를 채웁니다.
#   5. 점수가 같은 술(도수 ±3% 안)은 고른 맛 구조에 따라 돌아가며 앞에 섭니다.
# (예전에는 도수를 술마다 25% 로 섞어 계산해, '도수 높게'만 고르면 산미 · 바디감과 상관없이 증류주가 나왔습니다.)
TASTE_AXES = ("sweet", "sour", "body", "intensity")
MAX_TASTE_DISTANCE = len(TASTE_AXES) * 5**2
AROMA_MISMATCH = 0.15  # 향의 결이 다르면 맛 구조 일치율에서 빼는 몫
ABV_TIE_BREAK = 0.03  # 도수 범위와의 거리 — 맛 구조가 거의 같은 분류끼리만 순서를 바꿀 만큼 작게
ABV_SPAN = 35  # 이만큼(%) 차이 나면 도수가 '가장 먼' 것으로 봄
ABV_WEIGHT = 0.15  # 술마다 도수 거리를 빼는 몫 — 맛 구조 한두 단계 차이만큼. 분류 고르기는 여전히 맛이 먼저
PER_CATEGORY = 2  # 여섯 가지 가운데 다른 분류에서 고르는 최대 수
BEST_PER_CATEGORY = 3  # 가장 맞는 분류에서는 3가지까지 — "이런 술도 맞아요"에 같은 분류의 술이 먼저 나오게(3 + 2 + 1 → 늘 3개 이상의 분류)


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


def drink_score(order: float, abv: int | None, target: int) -> float:
    """술 한 가지의 점수 = 분류의 맛 구조 점수 − 원하는 도수와의 거리.
    ±3% 안('도수 딱 맞음')은 같다고 봐서, 1~2% 차이로 늘 같은 술만 이기지 않게 합니다. 도수를 모르면 가장 먼 것으로 봅니다."""
    if abv is None:
        return order - ABV_WEIGHT
    gap = 0.0 if abs(abv - target) <= 3 else abv_gap(abv, target)
    return order - ABV_WEIGHT * gap


def turn_key(answer: dict, drink_no: int) -> int:
    """점수가 같은 술끼리의 순서. 고른 맛 구조에 따라 돌아가며 앞에 서게 합니다(같은 답이면 늘 같은 결과)."""
    seed = sum((i + 1) * answer[key] for i, key in enumerate(TASTE_AXES)) + 7 * answer["abv"]
    return (drink_no * 7 + seed) % 31


def pick_varied(candidates: list[dict], limit: int) -> list[dict]:
    """점수 높은 순으로 고르되, 가장 맞는 분류는 BEST_PER_CATEGORY · 나머지 분류는 PER_CATEGORY 가지까지 · 같은 이름은 한 번만.
    (예전에는 가장 맞는 분류의 술을 모두 앞에 놓아, 여섯 가지가 한두 분류 · 비슷한 술로만 채워졌습니다)
    그래도 모자라면 남은 술로 채웁니다."""
    picked, per_category, names = [], {}, set()
    for drink in candidates:
        if len(picked) == limit:
            break
        cap = BEST_PER_CATEGORY if drink["category_rank"] == 1 else PER_CATEGORY
        if per_category.get(drink["category_id"], 0) >= cap or drink["name"] in names:
            continue
        picked.append(drink)
        per_category[drink["category_id"]] = per_category.get(drink["category_id"], 0) + 1
        names.add(drink["name"])
    picked += [d for d in candidates if d not in picked][: limit - len(picked)]
    return picked


def recommend_drinks(answer: dict, limit: int = 6) -> dict:
    """술마다 '맛 구조 + 도수' 점수를 매기고, 가장 맞는 분류의 술 세 가지까지 먼저, 나머지는 여러 분류에서 고르게 채웁니다."""
    target = abv_target(answer["abv"])
    ranked = rank_categories(answer)
    candidates = []
    for rank, item in enumerate(ranked):
        category = item["category"]
        for drink in category["drinks"]:
            candidates.append({
                **drink,
                "category_id": category["id"],
                "category_name": category["name"],
                "category_rank": rank + 1,
                "match": round(item["match"] * 100),  # 맛 구조 일치율(분류 기준)
                "abv_fit": abv_fit_label(drink["abv"], target),
                "_score": drink_score(item["order"], drink["abv"], target),
            })
    # 가장 맞는 분류가 언제나 먼저(맛이 우선) — 그 안에서는 도수가 가까운 순
    candidates.sort(key=lambda d: (d["category_rank"] != 1, -round(d["_score"], 6), turn_key(answer, d["no"])))
    drinks = [{k: v for k, v in d.items() if k != "_score"} for d in pick_varied(candidates, limit)]
    best = ranked[0]["category"]
    return {
        "category": {key: best.get(key) for key in ("id", "name", "like", "profile", "aroma", "photo")},
        "category_match": round(ranked[0]["match"] * 100),
        "ranking": [{"id": r["category"]["id"], "name": r["category"]["name"], "match": round(r["match"] * 100)} for r in ranked],
        "drinks": drinks,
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


# ---------- 제주 양조장 자료 (양조장 여행 · 판매처의 양조장 직판이 함께 씀) ----------
# 위치 정확도(building · road · village)를 함께 둬 화면이 '대략'을 밝히게 합니다.
def nearby_data() -> dict:
    return load_data()["shops"]["nearby"]


