"""제주의 축제 주소. 누구나 볼 수 있습니다. (일은 services/festivals.py, 자료는 data/festivals.json)"""

from typing import Annotated

from fastapi import APIRouter, Query

from schemas import NoteFestivals
from services import festivals, i18n

router = APIRouter(prefix="/note/festivals", tags=["제주 술 이야기 노트"])


@router.get("", response_model=NoteFestivals)
def festival_list(lang: Annotated[str, Query(max_length=5, description="ko · en · zh. 없거나 모르면 ko")] = "ko"):
    """홈 화면 슬라이드: 제주에서 해마다 열리는 축제(이름 · 시기 · 장소 · 공식 안내 주소 · CC 사진)."""
    return i18n.translate(festivals.load_data(), lang)
