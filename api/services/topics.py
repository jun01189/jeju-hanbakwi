"""기업 주제 세 가지의 샘플 기능이 하는 일.

  coast   트윈쉽스(관광)       — 해안 명소와 포구를 "섬을 한 바퀴 도는 순서"로 줄 세워 미리 보기
  global  함께공(외국인)       — 외국인에게 보여 줄 제주 소개(영어 · 일본어 · 중국어)
  local   탐라아라길(로컬상품) — 전통주 · 제철 특산품 · 양조장

DB 를 부르지 않는 순수한 계산만 둡니다. DB 에서 받은 목록은 주소(routers/topics.py) 쪽에서 넘겨줍니다.
글과 샘플 자료는 data/topic_global.json, data/topic_local.json 에 있습니다. 내 주제로 바꿀 때는 그 두 파일부터 고치세요.
"""

import json
import re
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from math import atan2, cos, degrees, radians
from pathlib import Path

DATA_DIR = Path(__file__).parent.parent / "data"

# 세 기업이 공통으로 요구한 표시. 화면은 이 글을 주제 화면 맨 위에 늘 보여 줍니다.
LEARNING_NOTICE = "학습용 결과물입니다. 공식 안내가 아닙니다."

# brief 는 기업의 과제 소개 영상(2026-11)에서 옮긴 조건입니다 — 범위 · 대상 · 형식, 만들 때 지킬 것, 발표에서 보여 줄 것.
# story 는 "제주 이야기를 하나 골라 담아 달라"는 요구에 이 샘플이 고른 답입니다.
TOPICS = [
    {"id": "coast", "company": "트윈쉽스", "field": "관광",
     "question": "여행자가 제주 해안의 관광지 · 명소 · 포구를 미리 보고 즐길 수 있게 하려면?",
     "title": "미리 보는 제주 해안",
     "summary": "해안 명소와 포구를 섬을 한 바퀴 도는 순서로 넘겨 보며, 사진과 지도로 먼저 다녀옵니다.",
     "brief": {
         "scope": "제주 해안의 관광지 · 명소 · 포구",
         "target": "여행자",
         "format": "자유 — 이미지 · 영상 같은 콘텐츠, 또는 앱 · 웹 서비스",
         "story": "해녀와 제주어 — 해안에서 만나는 바다 낱말",
         "rules": [
             "운항 시간 · 요금 · 개방 여부는 지어내지 않고 공식 링크로 안내합니다.",
             "결과물에 '학습용'이라고 표시합니다.",
             "해녀 작업장 · 마을어장 · 보호구역은 보기만 하도록 안내합니다.",
             "다른 사람의 사진 · 영상은 출처와 이용 조건을 확인한 뒤 씁니다.",
         ],
         "present": [
             "누구를 위한 것인지 한 문장으로 말하기",
             "결과물을 직접 보여 주기",
             "정보를 공식 출처와 맞춰 본 점 하나",
             "담은 제주 이야기 소개하기",
         ],
         "notice": LEARNING_NOTICE,
     }},
    {"id": "global", "company": "함께공", "field": "외국인",
     "question": "해외에 사는, 한국 여행을 준비하는 외국인이 제주도를 · 서귀포를 더 쉽게 알게 하려면?",
     "title": "Discover Jeju",
     "summary": "영어 · 중국어(번체 · 간체) · 일본어로 제주와 서귀포를 소개하고, 번역 앱이 틀리는 메뉴를 풀어 주고, 구글 지도로 이어 줍니다.",
     "brief": {
         "scope": "제주도 · 서귀포 — 예약하기 전에 알아보는 단계",
         "target": "해외에 살며 한국 여행을 준비하는 외국인 (누구를 도울지 한 사람으로 좁히기 — 예: 대만 커플)",
         "format": "자유 — '사람 × 도구 × 제주 IP'로 고르고, 결과물이 무엇이든 한 장으로 요약",
         "story": "제주어와 향토 음식 — 몸국은 Body Soup 이 아닙니다",
         "rules": [
             "막히는 곳 세 군데에서 고릅니다 — 이름을 못 찾음 · 차 없이 못 감 · 메뉴와 간판을 못 읽음.",
             "제출은 한 장: ① 사람 ② 막힌 순간 ③ 근거 ④ 제안 한 줄(콘텐츠 · 플랫폼 · 기능).",
             "근거는 리서치 · 인터뷰 · 화면 갈무리처럼 확인할 수 있는 것으로 댑니다.",
         ],
         "present": [
             "리서치 근거가 있는가",
             "실제로 작동하는가",
             "함께공이 바로 쓸 수 있는가",
         ],
         "notice": LEARNING_NOTICE,
     }},
    {"id": "local", "company": "탐라아라길", "field": "로컬상품",
     "question": "양조장과 전통주를 사람들이 더 알고, 찾고, 경험하게 하려면?",
     "title": "제주 술 · 특산품 도감",
     "summary": "이번 달 제철 특산품과 꽃, 전통주 이야기, 양조장 위치를 알기 · 찾기 · 경험하기 순서로 봅니다.",
     "brief": {
         "scope": "탐라아라길 양조장 · 제주 전통주 · 제주 특산품",
         "target": "전통주가 낯선 또래 · 제주 여행객",
         "format": "자유 — 콘텐츠 · 앱 · 웹",
         "story": "꽃술에 담긴 제주의 꽃(동백 · 유채 · 메밀)과 신화 속 메밀 이야기",
         "rules": [
             "과음을 부추기거나 미성년자를 대상으로 하거나 음주운전을 떠올리게 하는 표현은 피합니다.",
             "도수 · 원료 · 산지 같은 제품 · 특산품 정보는 회사에 확인합니다.",
             "사진 · 음악은 출처와 이용 조건을 확인하고 씁니다.",
             "결과물에 '학습용 결과물(공식 안내 아님)'이라고 표시합니다.",
             "로고 · 제품 사진은 과제용으로만 씁니다.",
         ],
         "present": [
             "누구를 위한 것인가 — 전통주가 낯선 한 사람을 떠올리며",
             "무엇을 돕나 — 알기 · 찾기 · 경험하기 가운데",
             "제주 이야기가 담겼나",
             "정보가 정확한가 — 회사 · 공식 출처와 맞춰 본 점",
         ],
         "notice": LEARNING_NOTICE,
     }},
]


@lru_cache
def load_data(name: str) -> dict:
    """data 폴더의 json 을 한 번만 읽어 둡니다."""
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


# ---------- coast: 해안 한 바퀴 ----------
ISLAND_CENTER = (33.38, 126.55)   # 제주도 가운데(한라산 부근). 여기서 본 방향으로 해안을 나눕니다.

# 북쪽(제주공항 쪽)에서 시작해 시계 방향으로 한 바퀴. start 는 그 구간이 시작하는 방위각(북 = 0도, 동 = 90도)입니다.
COAST_SECTIONS = [
    {"id": "north", "label": "북쪽 해안", "start": 315},
    {"id": "east", "label": "동쪽 해안", "start": 45},
    {"id": "south", "label": "남쪽 해안", "start": 135},
    {"id": "west", "label": "서쪽 해안", "start": 225},
]
COAST_KINDS = ["포구 · 항", "해변", "해안 명소"]

# "모슬포항 방어거리"는 맞고 "항몽유적지"는 아니게: 항 뒤가 끝이거나 빈칸일 때만 항구로 봅니다.
PORT_WORDS = re.compile(r"포구|등대|항($|\s)")
BEACH_WORDS = re.compile(r"해수욕장|해변")


def bearing(lat: float, lng: float) -> float:
    """섬 가운데에서 그 곳을 바라본 방위각(0 이상 360 미만). 북 0 · 동 90 · 남 180 · 서 270."""
    center_lat, center_lng = ISLAND_CENTER
    north = lat - center_lat
    # 경도 1도는 위도 1도보다 짧습니다(제주에서는 약 0.83배). 맞춰 주지 않으면 방향이 동서로 쏠립니다.
    east = (lng - center_lng) * cos(radians(center_lat))
    return degrees(atan2(east, north)) % 360


def round_order(lat: float, lng: float) -> float:
    """한 바퀴에서의 차례. 북쪽 구간의 시작(315도)을 0 으로 두고 시계 방향으로 커집니다."""
    return (bearing(lat, lng) - COAST_SECTIONS[0]["start"]) % 360


def coast_section(lat: float, lng: float) -> str:
    """네 구간 가운데 어디인지. 구간은 90도씩입니다."""
    return COAST_SECTIONS[int(round_order(lat, lng) // 90)]["id"]


def coast_kind(title: str) -> str:
    if PORT_WORDS.search(title):
        return "포구 · 항"
    if BEACH_WORDS.search(title):
        return "해변"
    return "해안 명소"


def coast_tour(spots: list[dict]) -> dict:
    """바다 테마의 여행지를 받아 한 바퀴 순서로 줄 세웁니다. 위치가 없는 곳은 뺍니다."""
    located = [s for s in spots if s.get("lat") is not None and s.get("lng") is not None]
    located.sort(key=lambda s: (round_order(s["lat"], s["lng"]), s["id"]))
    items = [{**s, "kind": coast_kind(s["title"]), "section": coast_section(s["lat"], s["lng"])} for s in located]
    sections = [
        {"id": section["id"], "label": section["label"], "count": sum(1 for s in items if s["section"] == section["id"])}
        for section in COAST_SECTIONS
    ]
    # 제주 이야기(해녀의 바다 낱말) · 보기만 할 곳 · 공식 링크는 기업이 요구한 조건이라 늘 함께 보냅니다.
    extra = load_data("topic_coast.json")
    return {"sections": sections, "kinds": COAST_KINDS, "items": items,
            "story": extra["story"], "manners": extra["manners"], "official": extra["official"]}


# ---------- global: 외국인용 소개 ----------
DEFAULT_LANG = "en"


def global_pick_titles() -> list[str]:
    """소개에 쓰는 여행지의 우리말 이름. 주소 쪽이 이 이름으로 DB 에서 사진 · 번호를 찾아 옵니다."""
    return [pick["title"] for pick in load_data("topic_global.json")["picks"]]


def google_maps_link(spot: dict | None) -> str | None:
    """그 곳을 구글 지도에서 여는 주소. 외국인은 우리말 이름으로 검색하지 못하니 좌표로 엽니다.

    위치를 모르면(짝을 못 찾았거나 좌표가 없으면) None — 화면은 링크를 그리지 않습니다.
    """
    if not spot or spot.get("lat") is None or spot.get("lng") is None:
        return None
    return f"https://www.google.com/maps/search/?api=1&query={spot['lat']},{spot['lng']}"


def global_guide(lang: str, spots: list[dict]) -> dict:
    """고른 말(lang)로 된 소개 한 벌. 모르는 말이면 영어로 돌려줍니다.

    spots 는 DB 에서 찾은 여행지입니다. 이름이 같은 곳을 짝지어 붙이고, 없으면 spot 은 None 입니다(글만 보여 줌).
    """
    data = load_data("topic_global.json")
    if lang not in data["text"]:
        lang = DEFAULT_LANG
    by_title = {spot["title"]: spot for spot in spots}
    text = data["text"][lang]
    return {
        "lang": lang,
        "langs": data["langs"],
        "labels": text["labels"],
        "hero": text["hero"],
        "reasons": text["reasons"],
        "tips": text["tips"],
        "themes": {theme: names[lang] for theme, names in data["themes"].items()},
        "picks": [
            {"theme": pick["theme"], "name": pick["name"][lang], "blurb": pick["blurb"][lang],
             "korean": pick["title"], "seogwipo": pick["seogwipo"],
             "maps_url": google_maps_link(by_title.get(pick["title"])),
             "spot": by_title.get(pick["title"])}
            for pick in data["picks"]
        ],
        "menu": [
            {"korean": card["korean"], "roman": card["roman"], "wrong": card["wrong"],
             "name": card["name"][lang], "what": card["what"][lang]}
            for card in data["menu"]
        ],
        "links": [{"label": link["label"][lang], "url": link["url"][lang]} for link in data["links"]],
        "quiz": [
            {"id": question["id"], "text": question["text"][lang],
             "options": [{"theme": option["theme"], "label": option["label"][lang]} for option in question["options"]]}
            for question in data["quiz"]
        ],
    }


# ---------- local: 술 · 특산품 ----------
KST = timezone(timedelta(hours=9))


def this_month() -> int:
    """한국 시각으로 지금 몇 월인지. (서버는 다른 나라 시각으로 돌 수 있습니다)"""
    return datetime.now(KST).month


def local_guide(month: int) -> dict:
    """month 월 기준의 도감. 제철인 특산품이 앞에 옵니다(같으면 파일에 적힌 순서)."""
    data = load_data("topic_local.json")
    products = [{**product, "in_season": month in product["months"]} for product in data["products"]]
    products.sort(key=lambda product: not product["in_season"])   # sort 는 같은 값의 순서를 지켜 줍니다
    # 꽃은 줄 세우지 않습니다(세 가지뿐). 그 달에 피는지만 알려 줍니다.
    flowers = [{**flower, "in_bloom": month in flower["months"]} for flower in data["flowers"]]
    return {"month": month, "notice": data["notice"], "company": data["company"], "flowers": flowers,
            "drinks": data["drinks"], "products": products, "breweries": data["breweries"]}
