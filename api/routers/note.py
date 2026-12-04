"""「제주 술 이야기 노트」 주소. 누구나 볼 수 있습니다. (일은 services/note.py, 자료는 data/note.json)"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Request

from deps import get_guide_asker, get_optional_repo
from schemas import (
    NoteBreweryTripAnswer,
    NoteBreweryTripInfo,
    NoteBreweryTripPlan,
    NoteCourse,
    NoteGuideInfo,
    NoteGuideQuery,
    NoteGuideReply,
    NoteHome,
    NoteProductDetail,
    NoteProductSummary,
    NoteBrewery,
    NoteNearbyInfo,
    NoteNearbyQuery,
    NoteNearbyResult,
    NoteShops,
    NoteTasteAnswer,
    NoteTasteInfo,
    NoteTasteResult,
    NoteTripAnswer,
    NoteTripInfo,
    NoteTripResult,
)
from services import brewery_trip, guide, guide_ai, note, sellers
from services.photos import with_photo_addresses

log = logging.getLogger("note")
router = APIRouter(prefix="/note", tags=["제주 술 이야기 노트"])


@router.get("", response_model=NoteHome)
def home():
    """첫 화면: 안내 문구 · 메인 시 · 제주 술의 세 갈래."""
    data = note.load_data()
    return {key: data[key] for key in ("notice", "hero", "sool_kinds")}


@router.get("/products", response_model=list[NoteProductSummary])
def products():
    return [note.product_summary(p) for p in note.load_data()["products"]]


@router.get("/products/{product_id}", response_model=NoteProductDetail)
def product(product_id: str):
    found = note.find_product(product_id)
    if not found:
        raise HTTPException(404, "그런 제품이 없어요.")
    return note.product_detail(found)


@router.get("/taste", response_model=NoteTasteInfo)
def taste_info():
    """와인처럼 고르는 취향 찾기의 기준(맛 축 · 도수 단계 · 향의 결)과 취향 분류 8가지 · 술 33종, 탐라아라길 제품 태그."""
    data = note.load_data()
    return {**note.finder_data(), "filters": data["filters"]}


@router.post("/taste", response_model=NoteTasteResult)
def taste(answer: NoteTasteAnswer):
    """고른 맛 구조와 가까운 술을 일치율 순으로 돌려줍니다."""
    return note.recommend_drinks(answer.model_dump())


@router.get("/shops", response_model=NoteShops)
def shops():
    return note.load_data()["shops"]


@router.get("/shops/nearby", response_model=NoteNearbyInfo)
def nearby_info():
    """술 사기(판매처) 화면의 출발점 목록과 안내 문구."""
    return sellers.info()


@router.post("/shops/nearby", response_model=NoteNearbyResult)
def nearby(query: NoteNearbyQuery):
    """취향 술을 내 위치(또는 고른 출발점) 근처에서 살 수 있는 곳. 위치는 저장하지 않습니다."""
    return sellers.recommend(query.lat, query.lng, query.drinks, query.limit, query.label)


@router.get("/guide", response_model=NoteGuideInfo)
def guide_info():
    """술길 안내 챗봇의 첫 인사와 예시 질문."""
    return guide.info()


@router.post("/guide", response_model=NoteGuideReply)
def guide_answer(query: NoteGuideQuery, ask=Depends(get_guide_asker)):
    """AI(키가 없으면 규칙)가 노트 자료로 양조장 · 구매처 · 체험을 답합니다. 질문 글과 위치는 저장하지 않습니다."""
    history = [turn.model_dump() for turn in query.history]
    return guide_ai.answer(query.message, query.drink, query.lat, query.lng, query.label, history, ask=ask)


@router.get("/brewery", response_model=NoteBrewery)
def brewery():
    return note.load_data()["brewery"]


@router.get("/trip", response_model=NoteTripInfo)
def trip_questions():
    data = note.load_data()
    return {"questions": data["trip_quiz"], "notice": data["trip_notice"], "source": data["trip_source"]}


def _with_spots(courses: list[dict], season: str | None, request: Request, repo) -> list[dict]:
    # 정류장 이름을 DB 관광지와 한 번에 맞춰 봅니다. 일정에는 DB 에 있는 장소만 이어 붙입니다.
    # DB 에 닿지 못해도 코스(이름 · 설명)는 data/note.json 에 있으므로, 사진 · 좌표 없이라도 돌려줍니다.
    try:
        rows = repo.list_by_titles(note.stop_titles(courses, season)) if repo else []
    except Exception as error:  # DB 가 없거나 꺼져 있을 때
        log.warning("코스 정류장의 관광지를 불러오지 못해 이름만 보냅니다: %s", error)
        rows = []
    spots = with_photo_addresses(rows, request)
    by_title = {spot["title"]: spot for spot in spots}
    return [note.attach_spots(course, season, by_title) for course in courses]


@router.post("/trip", response_model=NoteTripResult)
def trip(answer: NoteTripAnswer, request: Request, repo=Depends(get_optional_repo)):
    """여행 취향 3문항으로 코스를 추천합니다. 첫째가 추천 코스, 나머지는 다른 코스입니다."""
    ranked = _with_spots(note.rank_courses(answer.model_dump()), answer.season, request, repo)
    data = note.load_data()
    return {
        "best": ranked[0],
        "others": ranked[1:],
        "tip": data["companion_tips"].get(answer.companion, ""),
        "notice": data["trip_notice"],
    }


@router.get("/brewery-trip", response_model=NoteBreweryTripInfo)
def brewery_trip_questions():
    """양조장 여행 문항(어디에서 · 하고 싶은 것 · 궁금한 술)과 GPS 를 못 쓸 때의 출발점."""
    return brewery_trip.info()


@router.post("/brewery-trip", response_model=NoteBreweryTripPlan)
def brewery_trip_plan(answer: NoteBreweryTripAnswer):
    """내 위치(또는 출발점)에서 고른 조건으로 운영 확인된 양조장만 이어 시간표가 있는 코스를 짭니다."""
    found = brewery_trip.plan(answer.model_dump())
    if found is None:
        raise HTTPException(status_code=404, detail="모르는 출발지예요.")
    return found


@router.get("/courses/{course_id}", response_model=NoteCourse)
def course(course_id: str, request: Request, season: str | None = None, repo=Depends(get_optional_repo)):
    """저장·공유한 코스를 다시 열 때 씁니다."""
    found = note.find_course(course_id)
    if not found:
        raise HTTPException(404, "그런 코스가 없어요.")
    return _with_spots([found], season, request, repo)[0]
