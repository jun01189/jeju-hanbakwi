"""운영 확인용 주소.

  /health  서버가 켜져 있는지만 봅니다. (배포 서비스가 주기적으로 부르는 용도)
  /status  무엇이 연결됐고 무엇이 빠졌는지 봅니다. 배포한 뒤 문제가 생기면 가장 먼저 여는 주소입니다.

/status 는 "있다/없다"만 알려 줍니다. 키 값 자체는 절대 내보내지 않습니다.
"""

import logging

from fastapi import APIRouter, Depends

from config import settings
from deps import get_optional_repo
from schemas import Status
from services import place_lookup
from services.photos import count_photos

log = logging.getLogger("system")
router = APIRouter(tags=["운영"])


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/status", response_model=Status)
def status(repo=Depends(get_optional_repo)):
    # DB 설정이 비어 있으면 repo 는 None — 연결을 만들다 500 이 나지 않고 'error' 로 알려 줍니다
    try:
        if repo is None:
            raise RuntimeError("DB 설정(SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY)이 비어 있음")
        _, spots = repo.list_spots(size=1)
        database = "ok"
    except Exception as error:  # 고장 났을 때 보려고 만든 주소라, 스스로는 죽지 않아야 합니다
        log.warning("DB 확인 실패: %s", error)
        database, spots = "error", None
    return {
        "database": database,  # DB 에 닿는지
        "spots": spots,  # 관광지 수 (0 이면 데이터를 아직 안 넣은 것)
        "ai": "ai" if settings.gemini_api_key else "rule",  # 일정을 AI 로 짜는지, 규칙으로만 짜는지
        "login": "on" if settings.supabase_url and settings.supabase_service_role_key else "off",
        "photos": count_photos(),  # 서버에 들어 있는 사진 수
        "kakao": "on" if place_lookup.kakao_key() else "off",  # 관리자 도우미의 전화번호 찾기(카카오 REST 키, 모양이 맞을 때만 on) — 값은 내보내지 않음
    }
