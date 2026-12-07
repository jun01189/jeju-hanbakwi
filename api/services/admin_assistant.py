"""관리자 AI 도우미(Gemini). 손볼 곳을 정리해 주고, 자료 고치기를 '제안'합니다.

- AI 는 고치지 않습니다. 고칠 내용(edits)을 제안만 하고, 관리자가 화면에서 '적용'을 눌러야 저장됩니다.
- 전화번호 · 주소 · 좌표는 관리자가 대화에 직접 적은 값만 받습니다. AI 가 지어낸 값은 서버가 버립니다(grounded).
- 카카오맵에 같은 가게는 있는데 번호가 없으면 'phone_checked(카카오맵에도 없음)'를 제안합니다. 적용하면 손볼 곳에서 빠집니다.
- 관리자가 "전화번호를 찾아 줘"라고 하면 AI 는 lookups 에 곳을 적고, 서버가 카카오맵(장소 검색)에 공개된 번호를 찾아
  출처와 함께 제안합니다(services/place_lookup.py). 이때도 저장은 관리자가 '적용'을 눌러야 됩니다.
- AI 에게는 노트 장소 자료와 손볼 점만 줍니다. 사용자 이메일 같은 개인정보는 보내지 않습니다.
"""

import json
import logging
import re

from config import settings
from services import admin_overview, guide_ai, note_edits, place_lookup
from services.plan_ai import extract_json

log = logging.getLogger("admin_assistant")

MAX_OUTPUT_TOKENS = 1500
MAX_EDITS = 5
MAX_LOOKUPS = 5   # 한 번에 카카오에서 찾아올 곳 수
FROM_ADMIN_ONLY = ("phone", "address", "lat", "lng")   # 관리자가 알려 준 값만 쓰는 칸

SYSTEM_PROMPT = """너는 '제주 술 이야기 노트' 관리자를 돕는 도우미다. 사이트의 양조장 · 판매처 · 명소 자료를 살피고 고치는 일을 돕는다.
규칙:
- [관리 자료]에 있는 곳과 손볼 점(problems)만 말한다. 자료에 없는 곳을 지어내지 않는다.
- 관리자가 고쳐 달라고 하면 edits 에 제안을 넣는다. 저장은 관리자가 화면에서 '적용'을 눌러야 된다.
  그러니 "고쳤어요"라고 하지 말고 "아래 '적용'을 누르면 바뀌어요"라고 말한다.
- phone_checked 칸은 edits 에 쓰지 않는다(서버가 카카오맵을 확인하고 만든다).
- 전화번호 · 주소 · 위도 · 경도는 관리자가 대화에 직접 적은 값만 edits 에 쓴다. 기억이나 추측으로 채우지 않는다.
- 관리자가 번호를 주지 않고 전화번호를 "찾아 줘 · 가져와 줘 · 채워 줘"라고 하면, 그 곳들을 lookups 에 넣는다(5곳 이하).
  서버가 카카오맵에 공개된 번호를 찾아 출처와 함께 제안 카드로 보여 준다. reply 에는 "카카오맵에서 찾아본 결과를 아래에 보여 드려요"처럼 말하고 번호는 적지 않는다.
- 소개(판매처 note, 명소 intro)와 지역(area)은 관리자가 부탁하면 짧게 다듬어 제안해도 된다.
- 고칠 수 있는 칸: 양조장 phone · address · area · lat · lng / 판매처 phone · address · area · note · lat · lng / 명소 area · intro · lat · lng.
  이름 · 술 정보 · 사진은 여기서 못 고친다. 그런 것은 api/data/note.json 을 고쳐 다시 배포해야 한다고 안내한다.
- 손볼 곳을 물으면 전화번호 → 좌표 → 사진 출처 순으로 정리한다. 술을 권하는 말은 하지 않는다.
- 한국어 존댓말, reply 는 2~5문장.
- 설명 없이 JSON 하나만 출력한다:
{"reply": "답", "edits": [{"section": "양조장 | 판매처 | 명소", "id": "자료의 id", "field": "칸 이름", "value": "새 값"}],
 "lookups": [{"section": "양조장 | 판매처", "id": "자료의 id"}],
 "suggestions": ["관리자가 이어서 물을 만한 짧은 말 두세 개"]}
- edits 는 5개 이하. 고칠 것이 없으면 []."""


def ask_gemini(system: str, prompt: str) -> tuple[str, dict]:
    """술길 안내와 같은 Gemini 부르기, 답만 조금 더 길게. 테스트에서는 가짜로 바꿉니다(deps.get_admin_asker)."""
    return guide_ai.guide_ask_gemini(system, prompt, max_output_tokens=MAX_OUTPUT_TOKENS)


def context() -> dict:
    """AI 에게 주는 관리 자료: 장소(지금 사이트에 보이는 값)와 손볼 점, 술 쪽 손볼 점."""
    places = admin_overview.places()
    overview = admin_overview.overview()
    keep = ("section", "id", "name", "area", "address", "phone", "lat", "lng", "description", "problems", "edited")
    return {
        "counts": overview["counts"],
        "places": [{key: place[key] for key in keep} for place in places["items"]],
        "drink_problems": [i for i in overview["issues"] if i["section"] == "술"],
    }


def build_prompt(message: str, history: list[dict]) -> str:
    lines = ["[관리 자료]", json.dumps(context(), ensure_ascii=False)]
    if history:
        lines.append("[앞 대화]")
        lines += [f"{'관리자' if h['role'] == 'user' else '도우미'}: {h['text']}" for h in history]
    lines.append(f"[관리자] {message}")
    return "\n".join(lines)


def grounded(field: str, value, admin_text: str) -> bool:
    """전화번호 · 주소 · 좌표가 관리자가 적은 글에 정말 있는지. (AI 가 지어낸 값을 막습니다)"""
    if field == "phone":
        return re.sub(r"\D", "", str(value)) in re.sub(r"\D", "", admin_text)
    if field in ("lat", "lng"):
        numbers = [float(n) for n in re.findall(r"\d+\.\d+", admin_text)]
        return any(abs(n - float(value)) < 1e-6 for n in numbers)
    squash = lambda text: re.sub(r"\s+", "", str(text))  # noqa: E731
    return squash(value) in squash(admin_text)


def check_edits(raw: list, admin_text: str) -> tuple[list[dict], list[str], list[tuple[str, str]]]:
    """AI 가 제안한 고치기를 검사합니다. 통과한 제안, 뺀 까닭(관리자에게 보여 줄 문장),
    그리고 AI 가 지어낸 전화번호 대신 카카오에서 찾아올 곳을 돌려줍니다."""
    from services import note

    data = note.load_data()
    edits, notices, lookups = [], [], []
    for item in raw[:MAX_EDITS] if isinstance(raw, list) else []:
        if not isinstance(item, dict):
            continue
        section, item_id, field, value = (item.get(k) for k in ("section", "id", "field", "value"))
        place = note_edits.find(data, section, item_id) if isinstance(section, str) and isinstance(item_id, str) else None
        if place is None:
            notices.append("자료에 없는 곳을 고치자는 제안은 뺐어요.")
            continue
        name = place.get("name", item_id)
        try:
            clean = note_edits.validate(section, str(field), value)
        except ValueError as error:
            notices.append(f"{name}: {error}")
            continue
        label = note_edits.FIELDS[section][field]
        if field == "phone_checked":
            continue   # '번호 없음 확인'은 서버가 카카오맵을 본 뒤에만 만듭니다(lookup_phones)
        if field in FROM_ADMIN_ONLY and not grounded(field, clean, admin_text):
            if field == "phone":
                lookups.append((section, item_id))   # 지어낸 번호는 버리고 카카오맵에서 찾아봅니다
            else:
                notices.append(f"{name}의 {label}는 관리자님이 알려 준 값만 넣을 수 있어서 제안에서 뺐어요. 값을 적어 주세요.")
            continue
        if place.get(field) == clean:
            continue   # 이미 같은 값
        edits.append({"section": section, "id": item_id, "name": name, "field": field, "field_label": label,
                      "current": place.get(field), "value": clean, "source": None})
    return edits, list(dict.fromkeys(notices)), lookups


def lookup_phones(targets: list[tuple[str, str]], search=place_lookup.search_kakao) -> tuple[list[dict], list[str]]:
    """카카오맵에서 전화번호를 찾아 제안으로 만듭니다. 찾은 곳의 카카오맵 주소를 출처로 붙입니다."""
    from services import note

    data = note.load_data()
    edits, notices = [], []
    for section, item_id in list(dict.fromkeys(targets))[:MAX_LOOKUPS]:
        place = note_edits.find(data, section, item_id)
        if place is None or "phone" not in note_edits.FIELDS.get(section, {}):
            notices.append("전화번호를 찾을 수 없는 곳이 섞여 있어 뺐어요.")
            continue
        try:
            found = place_lookup.find_phone(place, search=search)
        except place_lookup.LookupUnavailable as error:
            notices.append(str(error))
            break   # 키가 없거나 카카오가 안 되면 나머지도 같으니 멈춥니다
        if not found["phone"]:
            if found["source"] and not place.get("phone_checked"):
                # 같은 가게는 카카오맵에 있는데 번호만 없음 → '확인함'으로 적어 손볼 곳 건수에서 빼자고 제안
                edits.append({"section": section, "id": item_id, "name": place.get("name", item_id), "field": "phone_checked",
                              "field_label": "전화번호 확인", "current": None, "value": place_lookup.NO_PUBLIC_PHONE,
                              "source": found["source"]})
                notices.append(f"{place.get('name')}: 카카오맵에도 전화번호가 없어요. 아래 '적용'을 누르면 손볼 곳 건수에서 빠져요.")
            else:
                notices.append(found["message"])
            continue
        try:
            clean = note_edits.validate(section, "phone", found["phone"])
        except ValueError:
            notices.append(f"{place.get('name')}: 카카오맵 번호({found['phone']}) 모양이 낯설어 뺐어요.")
            continue
        if place.get("phone") == clean:
            notices.append(f"{place.get('name')}: 이미 카카오맵과 같은 번호예요.")
            continue
        edits.append({"section": section, "id": item_id, "name": place.get("name", item_id), "field": "phone",
                      "field_label": "전화번호", "current": place.get("phone"), "value": clean, "source": found["source"]})
    return edits, list(dict.fromkeys(notices))


def answer(message: str, history: list[dict], ask=ask_gemini, search=place_lookup.search_kakao) -> dict:
    if not settings.gemini_api_key:
        return {"mode": "rule", "reply": "서버에 AI 키(GEMINI_API_KEY)가 없어 도우미가 답할 수 없어요. '양조장 · 명소'에서 손볼 곳을 확인해 주세요.",
                "edits": [], "notices": [], "suggestions": []}
    admin_text = "\n".join([h["text"] for h in history if h["role"] == "user"] + [message])
    try:
        text, used = ask(SYSTEM_PROMPT, build_prompt(message, history))
        log.info("관리자 도우미 AI 사용량: %s", used)   # 질문 글은 적지 않습니다
        ai = extract_json(text)
        reply = str(ai.get("reply") or "").strip()
        if not reply:
            raise ValueError("AI 답에 reply 가 없습니다.")
    except Exception as error:
        log.warning("관리자 도우미 AI 실패: %s", type(error).__name__)
        return {"mode": "rule", "reply": "AI 가 지금 답하지 못했어요. 잠시 뒤 다시 물어봐 주세요.",
                "edits": [], "notices": [], "suggestions": []}
    edits, notices, lookups = check_edits(ai.get("edits") or [], admin_text)
    asked = [(str(x.get("section")), str(x.get("id"))) for x in ai.get("lookups") or [] if isinstance(x, dict)]
    found, lookup_notices = lookup_phones(asked + lookups, search=search) if asked or lookups else ([], [])
    taken = {(e["section"], e["id"], e["field"]) for e in edits}
    edits += [e for e in found if (e["section"], e["id"], e["field"]) not in taken]
    notices = list(dict.fromkeys(notices + lookup_notices))
    suggestions = [str(s)[:60] for s in ai.get("suggestions") or [] if str(s).strip()][:3]
    return {"mode": "ai", "reply": reply[:800], "edits": edits, "notices": notices, "suggestions": suggestions}
