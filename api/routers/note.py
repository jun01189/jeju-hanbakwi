"""「제주 술 이야기 노트」 주소. 누구나 볼 수 있습니다. (일은 services/note.py, 자료는 data/note.json)"""

from fastapi import APIRouter, Depends, HTTPException, Request

from repo import get_repo
from schemas import (
    NoteCourse,
    NoteHome,
    NoteProductDetail,
    NoteProductSummary,
    NoteBrewery,
    NoteShops,
    NoteTasteAnswer,
    NoteTasteInfo,
    NoteTasteResult,
    NoteTripAnswer,
    NoteTripInfo,
    NoteTripResult,
)
from services import note
from services.photos import with_photo_addresses

router = APIRouter(prefix="/note", tags=["제주 술 이야기 노트"])


@router.get("", response_model=NoteHome)
def home():
    """첫 화면: 안내 문구 · 메인 시 · 꽃 달력."""
    data = note.load_data()
    return {key: data[key] for key in ("notice", "hero", "flowers")}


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
def taste_questions():
    data = note.load_data()
    return {"questions": data["taste_quiz"], "filters": data["filters"]}


@router.post("/taste", response_model=NoteTasteResult)
def taste(answer: NoteTasteAnswer):
    return note.recommend_taste(answer.model_dump())


@router.get("/shops", response_model=NoteShops)
def shops():
    return note.load_data()["shops"]


@router.get("/brewery", response_model=NoteBrewery)
def brewery():
    return note.load_data()["brewery"]


@router.get("/trip", response_model=NoteTripInfo)
def trip_questions():
    data = note.load_data()
    return {"questions": data["trip_quiz"], "notice": data["trip_notice"], "source": data["trip_source"]}


def _with_spots(courses: list[dict], season: str | None, request: Request, repo) -> list[dict]:
    # 정류장 이름을 DB 관광지와 한 번에 맞춰 봅니다. 일정에는 DB 에 있는 장소만 이어 붙입니다.
    spots = with_photo_addresses(repo.list_by_titles(note.stop_titles(courses, season)), request)
    by_title = {spot["title"]: spot for spot in spots}
    return [note.attach_spots(course, season, by_title) for course in courses]


@router.post("/trip", response_model=NoteTripResult)
def trip(answer: NoteTripAnswer, request: Request, repo=Depends(get_repo)):
    """여행 취향 3문항으로 코스를 추천합니다. 첫째가 추천 코스, 나머지는 다른 코스입니다."""
    ranked = _with_spots(note.rank_courses(answer.model_dump()), answer.season, request, repo)
    data = note.load_data()
    return {
        "best": ranked[0],
        "others": ranked[1:],
        "tip": data["companion_tips"].get(answer.companion, ""),
        "notice": data["trip_notice"],
    }


@router.get("/courses/{course_id}", response_model=NoteCourse)
def course(course_id: str, request: Request, season: str | None = None, repo=Depends(get_repo)):
    """저장·공유한 코스를 다시 열 때 씁니다."""
    found = note.find_course(course_id)
    if not found:
        raise HTTPException(404, "그런 코스가 없어요.")
    return _with_spots([found], season, request, repo)[0]
