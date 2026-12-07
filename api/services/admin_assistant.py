"""관리자 AI 도우미(Gemini). 손볼 곳을 정리해 주고, 자료 고치기를 '제안'합니다.

- AI 는 고치지 않습니다. 고칠 내용(edits)을 제안만 하고, 관리자가 화면에서 '적용'을 눌러야 저장됩니다.
- 전화번호 · 주소 · 좌표는 관리자가 대화에 직접 적은 값만 받습니다. AI 가 지어낸 값은 서버가 버립니다(grounded).
- AI 에게는 노트 장소 자료와 손볼 점만 줍니다. 사용자 이메일 같은 개인정보는 보내지 않습니다.
"""

import json
import logging
import re

from config import settings
from services import admin_overview, guide_ai, note_edits
from services.plan_ai import extract_json

log = logging.getLogger("admin_assistant")

MAX_OUTPUT_TOKENS = 1500
MAX_EDITS = 5
FROM_ADMIN_ONLY = ("phone", "address", "lat", "lng")   # 관리자가 알려 준 값만 쓰는 칸

SYSTEM_PROMPT = """너는 '제주 술 이야기 노트' 관리자를 돕는 도우미다. 사이트의 양조장 · 판매처 · 명소 자료를 살피고 고치는 일을 돕는다.
규칙:
- [관리 자료]에 있는 곳과 손볼 점(problems)만 말한다. 자료에 없는 곳을 지어내지 않는다.
- 관리자가 고쳐 달라고 하면 edits 에 제안을 넣는다. 저장은 관리자가 화면에서 '적용'을 눌러야 된다.
  그러니 "고쳤어요"라고 하지 말고 "아래 '적용'을 누르면 바뀌어요"라고 말한다.
- 전화번호 · 주소 · 위도 · 경도는 관리자가 대화에 직접 적은 값만 쓴다. 기억이나 추측으로 채우지 않는다.
  값이 없으면 edits 를 비우고, 공식 홈페이지나 카카오맵에서 확인한 값을 알려 달라고 한다.
- 소개(판매처 note, 명소 intro)와 지역(area)은 관리자가 부탁하면 짧게 다듬어 제안해도 된다.
- 고칠 수 있는 칸: 양조장 phone · address · area · lat · lng / 판매처 phone · address · area · note · lat · lng / 명소 area · intro · lat · lng.
  이름 · 술 정보 · 사진은 여기서 못 고친다. 그런 것은 api/data/note.json 을 고쳐 다시 배포해야 한다고 안내한다.
- 손볼 곳을 물으면 전화번호 → 좌표 → 사진 출처 순으로 정리한다. 술을 권하는 말은 하지 않는다.
- 한국어 존댓말, reply 는 2~5문장.
- 설명 없이 JSON 하나만 출력한다:
{"reply": "답", "edits": [{"section": "양조장 | 판매처 | 명소", "id": "자료의 id", "field": "칸 이름", "value": "새 값"}],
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


def check_edits(raw: list, admin_text: str) -> tuple[list[dict], list[str]]:
    """AI 가 제안한 고치기를 검사합니다. 통과한 제안과, 뺀 까닭(관리자에게 보여 줄 문장)을 돌려줍니다."""
    from services import note

    data = note.load_data()
    edits, notices = [], []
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
        if field in FROM_ADMIN_ONLY and not grounded(field, clean, admin_text):
            notices.append(f"{name}의 {label}는 관리자님이 알려 준 값만 넣을 수 있어서 제안에서 뺐어요. 값을 적어 주세요.")
            continue
        if place.get(field) == clean:
            continue   # 이미 같은 값
        edits.append({"section": section, "id": item_id, "name": name, "field": field, "field_label": label,
                      "current": place.get(field), "value": clean})
    return edits, list(dict.fromkeys(notices))


def answer(message: str, history: list[dict], ask=ask_gemini) -> dict:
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
    edits, notices = check_edits(ai.get("edits") or [], admin_text)
    suggestions = [str(s)[:60] for s in ai.get("suggestions") or [] if str(s).strip()][:3]
    return {"mode": "ai", "reply": reply[:800], "edits": edits, "notices": notices, "suggestions": suggestions}
