"""기업 주제 주소: 주제 목록과, 주제마다 하나씩 만든 샘플 기능. 누구나 볼 수 있습니다.

기업이 낸 질문 세 가지를 지금 있는 데이터로 어떻게 풀 수 있는지 보여 주는 예시입니다. (일은 services/topics.py)
"""

from fastapi import APIRouter, Depends, Query, Request

from repo import get_repo
from schemas import CoastTour, GlobalGuide, LocalGuide, Topic
from services import topics
from services.photos import with_photo_address, with_photo_addresses

router = APIRouter(prefix="/topics", tags=["기업 주제"])


@router.get("", response_model=list[Topic])
def list_topics():
    return topics.TOPICS


@router.get("/coast", response_model=CoastTour)
def coast(request: Request, repo=Depends(get_repo)):
    """트윈쉽스(관광) — 바다 테마의 실외 여행지를 섬을 한 바퀴 도는 순서로."""
    spots, _ = repo.list_spots(theme="바다", indoor=False, size=300)
    tour = topics.coast_tour(spots)
    return {**tour, "items": with_photo_addresses(tour["items"], request)}


@router.get("/global", response_model=GlobalGuide)
def global_guide(request: Request, lang: str = Query(default="en", max_length=5), repo=Depends(get_repo)):
    """함께공(외국인) — lang(en · zh-TW · zh · ja)으로 된 제주 · 서귀포 소개. 모르는 말이면 영어."""
    guide = topics.global_guide(lang, repo.list_by_titles(topics.global_pick_titles()))
    for pick in guide["picks"]:
        if pick["spot"]:
            pick["spot"] = with_photo_address(pick["spot"], request)
    return guide


@router.get("/local", response_model=LocalGuide)
def local_guide(month: int | None = Query(default=None, ge=1, le=12, description="몇 월 기준으로 볼지. 없으면 이번 달")):
    """탐라아라길(로컬상품) — 양조장 소개 · 꽃 · 제철 특산품 · 전통주 · 양조장 위치."""
    return topics.local_guide(month or topics.this_month())
