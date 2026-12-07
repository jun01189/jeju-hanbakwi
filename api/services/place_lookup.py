"""카카오 로컬(장소 검색)에서 노트 장소의 공개 전화번호를 찾아옵니다. (관리자 AI 도우미가 씀)

- AI 가 번호를 지어내지 않도록, 번호는 오직 카카오맵에 공개된 값만 씁니다. 찾은 곳의 카카오맵 주소를 출처로 함께 줍니다.
- 같은 가게인지 확인: 카카오 장소 번호(kakao_url)가 같거나, 이름이 비슷하고 우리 좌표에서 300m 안이어야 합니다.
- 키(KAKAO_REST_API_KEY)가 없거나 실패하면 None — 관리자에게 까닭만 알립니다.
"""

import logging
import math
import re

import httpx

from config import settings

log = logging.getLogger("place_lookup")

SEARCH_URL = "https://dapi.kakao.com/v2/local/search/keyword.json"
NEAR_M = 300          # 이름이 비슷할 때 같은 곳으로 보는 거리
TIMEOUT_S = 5


class LookupUnavailable(RuntimeError):
    """키가 없거나 카카오가 답하지 않음."""


def distance_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def squash(name: str) -> str:
    return re.sub(r"[\s()·\-_.]", "", name).lower()


def kakao_place_id(kakao_url: str | None) -> str | None:
    found = re.search(r"place\.map\.kakao\.com/(\d+)", kakao_url or "")
    return found.group(1) if found else None


def kakao_key() -> str:
    """쓸 수 있는 키(영문 · 숫자만). 비었거나 한글 · 따옴표가 섞였으면 ""."""
    key = (settings.kakao_rest_api_key or "").strip()
    return key if key.isascii() and key.isalnum() else ""


def search_kakao(query: str, lat: float | None, lng: float | None) -> list[dict]:
    """카카오 키워드 검색. 좌표가 있으면 그 근처 2km 안을 가까운 순으로. (테스트에서는 가짜로 바꿉니다)"""
    key = kakao_key()
    if not settings.kakao_rest_api_key:
        raise LookupUnavailable("서버에 카카오 REST 키(KAKAO_REST_API_KEY)가 없어 번호를 찾아올 수 없어요.")
    # 키를 붙여 넣다 한글 · 따옴표가 섞이면 요청 머리글을 못 만들어 서버가 멈춥니다. 미리 막고 까닭을 알립니다.
    if not key:
        raise LookupUnavailable("서버의 카카오 REST 키 값에 영문 · 숫자가 아닌 글자(한글 · 따옴표 · 공백 등)가 섞여 있어요. "
                                "Vercel 환경 변수 KAKAO_REST_API_KEY 에 키만 다시 넣고 다시 배포해 주세요.")
    params = {"query": query, "size": 15}
    if lat is not None and lng is not None:
        params.update({"x": lng, "y": lat, "radius": 2000, "sort": "distance"})
    try:
        response = httpx.get(SEARCH_URL, params=params, timeout=TIMEOUT_S,
                             headers={"Authorization": f"KakaoAK {key}"})
        response.raise_for_status()
    except httpx.HTTPError as error:
        log.warning("카카오 장소 검색 실패: %s", type(error).__name__)
        raise LookupUnavailable("카카오 장소 검색이 지금 답하지 않아요. 키 · '카카오맵' 사용 설정을 확인해 주세요.") from None
    return response.json().get("documents", [])


def best_match(place: dict, documents: list[dict]) -> dict | None:
    """우리 자료의 곳과 같은 카카오 장소를 고릅니다. 확신이 없으면 None."""
    known_id = kakao_place_id(place.get("kakao_url"))
    if known_id:
        same = next((d for d in documents if d.get("id") == known_id), None)
        if same:
            return same
    name = squash(place.get("name", ""))
    for doc in documents:
        similar = name and (name in squash(doc.get("place_name", "")) or squash(doc.get("place_name", "")) in name)
        if not similar:
            continue
        if place.get("lat") is None or place.get("lng") is None:
            return doc
        if distance_m(place["lat"], place["lng"], float(doc["y"]), float(doc["x"])) <= NEAR_M:
            return doc
    return None


def find_phone(place: dict, search=search_kakao) -> dict:
    """{"phone": "064-…" 또는 None, "source": {"label", "url"} 또는 None, "message": 사람이 읽는 결과}"""
    documents = search(place.get("name", ""), place.get("lat"), place.get("lng"))
    doc = best_match(place, documents)
    if doc is None:
        return {"phone": None, "source": None, "message": f"{place.get('name')}: 카카오맵에서 같은 곳을 찾지 못했어요."}
    source = {"label": f"카카오맵 · {doc.get('place_name')}", "url": doc.get("place_url")}
    phone = (doc.get("phone") or "").strip()
    if not phone:
        return {"phone": None, "source": source, "message": f"{place.get('name')}: 카카오맵에도 전화번호가 없어요. 가게에 직접 확인이 필요해요."}
    return {"phone": phone, "source": source, "message": ""}


NO_PUBLIC_PHONE = "카카오맵에도 없음"   # phone_checked 에 넣는 값
