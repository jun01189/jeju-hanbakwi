"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB           → repo.get_repo (DB 없이도 돌아야 하는 주소는 아래 get_optional_repo)
  로그인 확인  → auth.get_current_user
  날씨         → 아래 get_weather_service
  AI 에게 묻기 → 아래 get_ai_asker · get_key_checker · get_guide_asker
"""

import logging

from repo import get_repo
from services import guide_ai, plan_ai, weather

log = logging.getLogger("deps")


def get_optional_repo():
    """DB 연결을 돌려주되, DB 설정이 없으면 None. (DB 없이도 일부라도 보여 줄 수 있는 주소에서 씁니다)"""
    try:
        return get_repo()
    except RuntimeError as error:
        log.warning("DB 설정이 없어 DB 없이 진행합니다: %s", error)
        return None


def get_weather_service():
    """날씨를 가져오는 함수를 돌려줍니다. (테스트에서는 가짜 날씨 함수로 바꿉니다)"""
    return weather.get_weather


def get_ai_asker():
    """AI 에게 일정을 묻는 함수를 돌려줍니다. (테스트에서는 가짜 AI 로 바꿉니다)"""
    return plan_ai.ask_gemini


def get_key_checker():
    """AI 키가 쓸 수 있는 키인지 확인하는 함수를 돌려줍니다. (테스트에서는 가짜로 바꿉니다)"""
    return plan_ai.check_gemini_key


def get_guide_asker():
    """술길 안내 챗봇이 AI 에게 묻는 함수를 돌려줍니다. (테스트에서는 가짜 AI 로 바꿉니다)"""
    return guide_ai.guide_ask_gemini


def get_admin_asker():
    """관리자 AI 도우미가 AI 에게 묻는 함수를 돌려줍니다. (테스트에서는 가짜 AI 로 바꿉니다)"""
    from services import admin_assistant
    return admin_assistant.ask_gemini


def get_place_search():
    """카카오 장소 검색 함수를 돌려줍니다. (테스트에서는 가짜 검색으로 바꿉니다)"""
    from services import place_lookup
    return place_lookup.search_kakao
