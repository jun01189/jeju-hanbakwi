"""제주 전통주 주소. 누구나 볼 수 있습니다. (일은 services/sool.py, 자료는 data/sool.json)"""

from fastapi import APIRouter

from schemas import SoolEvent, SoolFinderAnswer, SoolFinderInfo, SoolFinderResult, SoolGuide, SoolPlace
from services import sool

router = APIRouter(prefix="/sool", tags=["제주 전통주"])


@router.get("", response_model=SoolGuide)
def guide():
    """전통주의 정의 · 종류 · 제주 술 이야기, 그리고 모든 화면에 붙일 안내 문구."""
    data = sool.load_data()
    return {key: data[key] for key in ("notice", "definition", "definition_source", "kinds", "stories")}


@router.get("/events", response_model=list[SoolEvent])
def events():
    """축제·행사. status 는 오늘(한국 시간) 기준으로 서버가 계산합니다."""
    return sool.events(sool.today_kst())


@router.get("/shops", response_model=list[SoolPlace])
def shops():
    return sool.load_data()["shops"]


@router.get("/breweries", response_model=list[SoolPlace])
def breweries():
    return sool.load_data()["breweries"]


@router.get("/finder", response_model=SoolFinderInfo)
def finder_questions():
    """나만의 술 찾기 질문 네 가지."""
    return {"questions": sool.load_data()["finder"]["questions"]}


@router.post("/finder", response_model=list[SoolFinderResult])
def finder(answer: SoolFinderAnswer):
    """고른 맛(각 0~5)으로 술 종류를 일치율 높은 순으로 돌려줍니다."""
    return sool.rank_types(answer.model_dump())
