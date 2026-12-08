"""술길 안내 챗봇의 AI(Gemini) 답. 서버에 키가 없거나 AI 가 실패하면 규칙 방식(services/guide.py)으로 답합니다.

AI 에게는 질문과 노트 자료만 줍니다. AI 는 장소를 id 로만 고르고, 서버가 그 id 를 자료에서 찾아 카드를 다시 만듭니다.
그래서 AI 가 없는 가게를 지어내도 화면 카드에는 나오지 않습니다. (AGENTS.md: AI 가 지어낸 장소는 버린다)
위치 좌표는 AI 에게 보내지 않습니다. 위치를 알면 장소마다 "차로 약 N분"만 적어 줍니다.
"""

import json
import logging
import time

from config import settings
from services import brewery_trip, guide, note, sellers
from services.brewery_trip import travel
from services.plan_ai import add_tokens, extract_json

log = logging.getLogger("guide_ai")

AI_TIMEOUT_MS = 15_000  # 대화창이라 오래 기다리게 하지 않습니다. 넘으면 규칙 방식으로
RETRY_WAIT_S = 1  # Gemini 가 잠깐 붐빌 때(503) 한 번만 다시 묻기 전에 기다리는 시간
MAX_OUTPUT_TOKENS = 800  # 답이 길어지지 않게 (요금도 줄임)
INTENTS = ("buy", "visit", "where", "spots")

# AI 의 역할과 규칙. 답 모양(JSON)은 서버가 검사하므로 여기와 build_reply 를 함께 고칩니다.
SYSTEM_PROMPT = """너는 '제주 술 이야기 노트'의 술길 안내 도우미다. 제주 전통주 양조장 · 살 수 있는 곳 · 체험을 안내한다.
규칙:
- 아래 [노트 자료]에 있는 양조장 · 판매처 · 술만 말한다. 자료에 없는 가게 · 술 · 영업시간 · 가격 · 재고를 지어내지 않는다.
- 관광지(볼거리 · 명소)는 [노트 자료]의 spots 에서만 고른다. 양조장 · 판매처의 nearby_spot_ids 가 그곳에서 가까운 관광지다.
  "○○ 파는 곳 근처 관광지"는 그 술을 살 수 있는 곳(can_buy_here 인 양조장, 없으면 빚는 양조장)을 기준으로 고른다.
- 판매처는 [노트 자료]의 sellers(제주 술을 판다고 확인된 전통주 가게 · 양조장 직판)에서만 고른다. 마트 · 편의점 · 바틀샵은 추천하지 않는다.
- 가게에 특정 술이 있는지, 체험 예약이 되는지는 자료에 없다. 그런 것은 "전화로 확인해 주세요"라고 말한다.
- [노트 자료]의 origin 이 있으면 출발점을 아는 것이다. 위치를 모른다고 말하지 말고 travel_min 이 짧은 곳부터 안내한다.
  origin 이 null 일 때만, 가까운 곳을 물으면 동네 이름을 알려 달라고 한다. travel_min 이 있으면 "차로 약 N분"으로 말할 수 있다.
- 술을 권하거나 많이 마시게 하는 말은 하지 않는다. 시음을 말할 때는 운전하는 사람은 시음하지 않는다고 덧붙인다.
- 제주 전통주 · 양조장과 관계없는 질문에는 이 대화창이 돕는 일을 짧게 알려 준다.
- 한국어 존댓말, reply 는 2~4문장.
- 설명 없이 JSON 하나만 출력한다:
{"reply": "답", "drink": "자료에 있는 술 이름 또는 null",
 "intent": "buy | visit | where | spots | null", "brewery_ids": ["양조장 id"], "seller_ids": ["판매처 id"],
 "spot_ids": ["관광지 id"], "suggestions": ["사용자가 이어서 물을 만한 짧은 질문 두세 개(사용자 말투)"]}
- brewery_ids · seller_ids · spot_ids 는 각각 3개 이하, 답에서 말한 곳만 넣는다. 관광지를 물으면 기준이 된 양조장 · 판매처 id 도 함께 넣는다."""


def guide_ask_gemini(system: str, prompt: str, max_output_tokens: int = MAX_OUTPUT_TOKENS) -> tuple[str, dict]:
    """Gemini 에게 한 번 묻습니다. 돌려주는 값은 (AI 의 글, 사용량). 테스트에서는 가짜로 바꿉니다(deps.get_guide_asker)."""
    from google import genai
    from google.genai import errors, types

    client = genai.Client(api_key=settings.gemini_api_key, http_options=types.HttpOptions(timeout=AI_TIMEOUT_MS))
    config = types.GenerateContentConfig(
        system_instruction=system,
        temperature=0.3,
        max_output_tokens=max_output_tokens,
        response_mime_type="application/json",  # JSON 으로만 답하게
        thinking_config=types.ThinkingConfig(thinking_level="low"),
    )
    try:
        response = client.models.generate_content(model=settings.gemini_guide_model, contents=prompt, config=config)
    except errors.ServerError as error:
        if error.code != 503:  # 503(잠깐 붐빔)만 한 번 더. 504(느림)는 기다리게 하지 않고 규칙 방식으로
            raise
        time.sleep(RETRY_WAIT_S)
        response = client.models.generate_content(model=settings.gemini_guide_model, contents=prompt, config=config)
    used = {"ai_calls": 0, "tokens_in": 0, "tokens_out": 0, "tokens_total": 0}
    add_tokens(used, response.usage_metadata)
    return response.text or "", used


def brewery_facts(place: dict, origin: dict | None) -> dict:
    labels = note.load_data()["brewery_trip"]["activity_labels"]
    facts = {
        "id": place["id"],
        "name": place["name"],
        "area": place["area"],
        "drinks": place["drinks"],
        "activities": [labels[a] for a in place["activities"] if a in labels],
        "visiting_program": place["visiting"],  # 찾아가는 양조장
        "can_buy_here": guide.can_buy_at(place),
        "closed_days": place["closed_days"],
    }
    if origin:
        facts["travel_min"] = travel(origin, place)[1]
    facts["nearby_spot_ids"] = [s["id"] for s in guide.spots_near(place)]
    return facts


def seller_facts(seller: dict, origin: dict | None) -> dict:
    kinds = sellers.sellers_data()["kind_labels"]
    facts = {"id": seller["id"], "name": seller["name"], "kind": kinds[seller["kind"]], "area": seller["area"],
             "drinks_known": seller["drinks"]}
    if origin:
        facts["travel_min"] = travel(origin, seller)[1]
    facts["nearby_spot_ids"] = [s["id"] for s in guide.spots_near(seller)]
    return facts


def origin_text(origin: dict | None) -> str | None:
    """AI 에게 알려 줄 출발점. 위치를 알면 '모른다'고 답하지 않게 분명히 적습니다."""
    if not origin:
        return None
    if origin.get("outside"):
        return f"{origin['label']} (사용자가 제주 밖에 있어 공항에서 출발하는 것으로 계산함)"
    return origin.get("label") or "사용자의 현재 위치(GPS, 위치를 알고 있음)"


def note_context(origin: dict | None) -> dict:
    """AI 에게 주는 노트 자료. 좌표는 빼고, 위치를 알면 차로 걸리는 시간만 넣습니다."""
    return {
        "origin": origin_text(origin),
        "drinks": [{"name": name, "maker": maker or None} for name, maker in guide.drink_makers().items()],
        "breweries": [brewery_facts(p, origin) for p in guide.breweries()],
        "sellers": [seller_facts(s, origin) for s in sellers.recommendable()],
        "spots": [{"id": s["id"], "name": s["name"], "area": s["area"], "intro": s["intro"][:50]}
                  for s in brewery_trip.trip_data()["spots"]],
    }


def build_prompt(message: str, drink: str | None, origin: dict | None, history: list[dict]) -> str:
    lines = ["[노트 자료]", json.dumps(note_context(origin), ensure_ascii=False)]
    if drink:
        lines.append(f"[지금 보던 술] {drink}")
    if history:
        lines.append("[앞 대화]")
        lines += [f"{'사용자' if h['role'] == 'user' else '도우미'}: {h['text']}" for h in history]
    lines.append(f"[질문] {message}")
    return "\n".join(lines)


def find_origin(message: str, history: list[dict], lat: float | None, lng: float | None, label: str | None) -> dict | None:
    """출발점은 사용자가 말한 동네 → 앞 질문의 동네(최근 것부터) → GPS 순.
    AI 가 고른 동네는 쓰지 않습니다. 양조장이 있는 동네를 출발점으로 착각할 수 있어서입니다."""
    for text in [message] + [h["text"] for h in reversed(history) if h["role"] == "user"]:
        origin = guide.find_area(text)
        if origin:
            return origin
    if lat is not None and lng is not None:
        return guide.gps_origin(lat, lng, label)
    return None


def seller_card(seller: dict, origin: dict, drink: str | None) -> dict:
    km, minutes = travel(origin, seller)
    matched = [drink] if drink and drink in seller["drinks"] else []
    return {**seller, "distance_km": km, "travel_min": minutes, "matched": matched,
            "reasons": sellers.reasons(seller, matched)}


def build_reply(ai: dict, origin: dict | None) -> dict:
    """AI 답을 검사해 화면에 줄 모양으로. 자료에 없는 id · 술 · 동네는 버립니다."""
    drink = ai.get("drink") if ai.get("drink") in guide.drink_makers() else None
    intent = ai.get("intent") if ai.get("intent") in INTENTS else None

    places = {p["id"]: p for p in guide.breweries()}
    shops = {s["id"]: s for s in sellers.recommendable()}
    brewery_ids = list(dict.fromkeys(i for i in ai.get("brewery_ids") or [] if i in places))[: guide.LIMIT]
    seller_ids = list(dict.fromkeys(i for i in ai.get("seller_ids") or [] if i in shops))[: guide.LIMIT]

    cards = [guide.brewery_card(places[i], origin) for i in brewery_ids]
    shop_cards = [seller_card(shops[i], origin, drink) for i in seller_ids] if origin else []
    if intent == "buy" and origin and not shop_cards:
        # 살 곳을 물었는데 AI 가 고르지 않았으면, '어디서 사나요'와 같은 셈으로 채웁니다
        shop_cards = sellers.recommend(origin["lat"], origin["lng"], [drink] if drink else [], guide.LIMIT,
                                       origin.get("label"))["sellers"]

    # 관광지: 자료에 있는 id 만. 기준 장소(답에 나온 양조장 · 판매처 → 출발점)에서 차로 걸리는 시간을 붙입니다
    all_spots = {s["id"]: s for s in brewery_trip.trip_data()["spots"]}
    anchors = cards + shop_cards or ([origin] if origin else [])
    anchor = anchors[0] if anchors else None

    def nearest(spot: dict) -> dict | None:
        # 답에 양조장이 둘 이상이면 관광지마다 가장 가까운 곳을 기준으로 (먼 곳에서 잰 시간이 나오지 않게)
        return min(anchors, key=lambda a: travel(a, spot)[1]) if anchors else None

    spot_ids = list(dict.fromkeys(i for i in ai.get("spot_ids") or [] if i in all_spots))[: guide.LIMIT]
    spots = [guide.spot_card(all_spots[i], nearest(all_spots[i])) for i in spot_ids]
    if intent == "spots" and not spots and anchor:
        spots = guide.spots_near(anchor)

    reply = str(ai.get("reply") or "").strip()
    if not reply:
        raise ValueError("AI 답에 reply 가 없습니다.")
    suggestions = [str(s)[:60] for s in ai.get("suggestions") or [] if str(s).strip()][:3]
    return {
        "mode": "ai",
        "reply": reply[:600],
        "drink": drink,
        "maker": (guide.drink_makers().get(drink) or None) if drink else None,
        "intent": intent,
        "origin": origin,
        "breweries": cards,
        "sellers": shop_cards,
        "spots": spots,
        "suggestions": suggestions,
        "notice": guide.notice_for(origin),
    }


# 고른 언어로 답하게 덧붙이는 규칙. 이름은 자료와 맞춰 보도록 원어 그대로 둡니다
LANGUAGE_RULE = {
    "en": "- 이번에는 reply 와 suggestions 를 영어로 쓴다. 술 · 양조장 · 가게 · 관광지 이름은 [노트 자료]의 한국어 이름 그대로 쓰고, 필요하면 괄호에 로마자를 붙인다. drink 칸은 자료의 한국어 이름 그대로.",
    "zh": "- 이번에는 reply 와 suggestions 를 중국어 간체로 쓴다. 술 · 양조장 · 가게 · 관광지 이름은 [노트 자료]의 한국어 이름 그대로 쓰고, 필요하면 괄호에 설명을 붙인다. drink 칸은 자료의 한국어 이름 그대로.",
}


def system_prompt(lang: str = "ko") -> str:
    return SYSTEM_PROMPT + ("\n" + LANGUAGE_RULE[lang] if lang in LANGUAGE_RULE else "")


def answer(message: str, drink: str | None, lat: float | None, lng: float | None, label: str | None,
           history: list[dict], ask=guide_ask_gemini, lang: str = "ko") -> dict:
    """AI 로 답하고, 키가 없거나 실패하면 규칙 방식으로 답합니다."""
    rule = lambda: {"mode": "rule", **guide.answer(message, drink, lat, lng, label)}  # noqa: E731
    if not settings.gemini_api_key:
        return rule()
    known_drink = drink if drink in guide.drink_makers() else None
    origin = find_origin(message, history, lat, lng, label)
    try:
        text, used = ask(system_prompt(lang), build_prompt(message, known_drink, origin, history))
        log.info("술길 안내 AI 사용량: %s", used)  # 질문 글은 적지 않습니다
        return build_reply(extract_json(text), origin)
    except Exception as error:
        log.warning("술길 안내 AI 실패, 규칙 방식으로 답합니다: %s", type(error).__name__)
        return rule()
