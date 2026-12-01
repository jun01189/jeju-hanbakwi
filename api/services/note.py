"""「제주 술 이야기 노트」가 하는 일. 자료는 data/note.json (기획안을 따름).

DB 를 부르지 않는 순수한 계산만 둡니다. 여행 코스에 붙일 관광지는 주소(routers/note.py)가 DB 에서 받아 넘겨줍니다.
  - 취향 찾기: 고른 답(계절 · 음식 · 상황 · 이야기)과 제품 태그가 맞는 만큼 점수를 매겨 1~2종을 고릅니다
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


# ---------- 취향 찾기 ----------
def taste_score(product: dict, answer: dict) -> int:
    tags = product["tags"]
    score = 0
    if answer.get("season") and tags["season"] == answer["season"]:
        score += 3
    if answer.get("food") == "제주 음식" and product["series"] == "푸드페어링":
        score += 2
    if answer.get("food") == "꽃과 풍경" and product["series"] == "꽃술":
        score += 2
    if answer.get("situation") in tags["situation"]:
        score += 1
    if answer.get("story") and tags["story"] == answer["story"]:
        score += 1
    return score


def recommend_taste(answer: dict) -> dict:
    """점수가 높은 제품 1~2종. 2등이 1등과 같은 점수일 때만 함께 보여 줍니다(억지로 두 개를 채우지 않음)."""
    products = load_data()["products"]
    ranked = sorted(products, key=lambda p: taste_score(p, answer), reverse=True)  # 같은 점수면 원래 순서 유지
    best = ranked[0]
    picks = [best] + [p for p in ranked[1:2] if taste_score(p, answer) == taste_score(best, answer)]
    return {
        "headline": best["headline"],
        "message": f"당신의 취향은 '{best['headline']}'. {best['name']} 이야기를 읽어 보세요.",
        "results": [product_summary(p) for p in picks],
        "story": best["story"],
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
