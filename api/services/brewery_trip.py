"""양조장 여행 — 내 위치(GPS) 또는 고른 지역에서 가기 좋은 양조장 한 곳 + 다른 후보 두 곳.
손님은 보통 양조장을 한 곳만 들르므로, 여러 곳을 잇는 시간표 대신 "어디에서 찾을지"만 묻고 한 곳을 골라 줍니다.
내 위치를 쓰면 GPS 를 못 쓸 때 고른 출발점에서, 제주 밖이면 제주국제공항에서 출발합니다.

규칙은 단순하게 둡니다.
1. 내 위치면 출발지를 정하고(내 위치 → 출발점 → 제주 밖이면 공항) 전체 양조장에서 고릅니다.
2. 지역(제주시 · 동부 · 서부 · 서귀포 남부)이면 그 지역 양조장만 후보로 둡니다.
   손님이 어디 있는지 모르므로 거리 · 시간은 내지 않습니다(지역 가운데에서 잰 값은 손님에게 틀린 값이라서).
3. 맞는 정도: 하고 싶은 것(체험 · 견학 · 구매)이 확인된 곳 +3, 궁금한 술을 빚는 곳 +2.
4. 맞는 정도가 큰 곳부터, 같으면 가까운 곳부터 줄 세워 첫째가 추천, 그다음 두 곳이 다른 후보입니다.
   (한 곳만 가니 '맞는 곳'이 먼저 — 얼마나 멀리 갈지는 손님이 고른 시간이 정합니다)
5. 이동 시간은 직선거리 × 1.3(도로 굽음) ÷ 시속 40km 로 어림하고 5분 단위로 올립니다.
6. 추천 양조장에서 가까운 명소 3곳(data 의 30곳 가운데)을 '들른 뒤 가볼 만한 곳'으로 붙입니다.
   양조장 가게 사진은 자유 이용 사진이 없어, 화면은 가장 가까운 명소 사진을 대표 사진으로 씁니다.
"""

import math

from services import note
from services.nearby import distance_km

OTHER_COUNT = 2  # 추천 말고 함께 보여 줄 후보 수
VISIT_MINUTES = 60
CLASS_MINUTES = 120  # 클래스는 보통 2시간 안팎
ROAD_FACTOR = 1.3
SPEED_KMH = 40


def trip_data() -> dict:
    return note.load_data()["brewery_trip"]


def info() -> dict:
    """질문 세 가지 + GPS 를 못 쓸 때 고를 출발점('내 위치로 찾기'와 같은 목록)."""
    data = trip_data()
    return {
        "questions": data["questions"],
        "start_points": note.nearby_data()["start_points"],
        "activity_labels": data["activity_labels"],
        "drink_type_labels": data["drink_type_labels"],
        "notice": data["notice"],
        "total": len(note.nearby_data()["places"]),
    }


def drink_type(name: str, kind: str | None) -> str | None:
    """술 종류(facts.kind) → 손님이 고르는 네 갈래. 종류가 비어 있으면 이름으로만 판단합니다."""
    text = kind or ""
    if text.startswith("탁주") or "탁주" in name:
        return "takju"
    if "약주" in text or "청주" in text:
        return "yakju"
    if "증류주" in text:
        return "spirit"
    if "과실주" in text or "리큐르" in text:
        return "fruit"
    return None


def place_drink_types(place: dict) -> list[str]:
    kinds = {d["name"]: (d.get("facts") or {}).get("kind") for c in note.finder_data()["categories"] for d in c["drinks"]}
    found = {drink_type(name, kinds.get(name)) for name in place["drinks"]}
    return [t for t in ("takju", "yakju", "spirit", "fruit") if t in found]


def score(place: dict, answer: dict, labels: dict) -> tuple[float, list[str]]:
    points, reasons = 0.0, []
    purpose, drink = answer["purpose"], answer["drink"]
    if purpose != "any" and purpose in place["activities"]:
        points += 3
        reasons.append(f"{labels['activity'][purpose]} 확인된 곳")
    if drink != "any" and drink in place["drink_types"]:
        points += 2
        reasons.append(f"{labels['drink'][drink]}를 빚는 곳")
    if place["visiting"]:  # 까닭으로만 보여 주고 순서에는 쓰지 않습니다
        reasons.append("정부 선정 '찾아가는 양조장'")
    return points, reasons


def travel(a: dict, b: dict) -> tuple[float, int]:
    """두 곳 사이의 어림 도로 거리(km)와 이동 시간(분, 5분 단위 올림)."""
    km = distance_km(a["lat"], a["lng"], b["lat"], b["lng"]) * ROAD_FACTOR
    minutes = max(5, math.ceil(km / SPEED_KMH * 60 / 5) * 5)
    return round(km, 1), minutes


def resolve_start(answer: dict) -> tuple[dict | None, bool]:
    """출발지와 '제주 밖이라 공항으로 바꿨는지'. 내 위치가 있으면 내 위치, 없으면 고른 출발점."""
    nearby = note.nearby_data()
    points = {s["id"]: s for s in nearby["start_points"]}
    if answer.get("lat") is not None and answer.get("lng") is not None:
        center = nearby["jeju_center"]
        if distance_km(answer["lat"], answer["lng"], center["lat"], center["lng"]) > nearby["outside_km"]:
            return points["airport"], True
        return {"id": "gps", "label": "내 위치", "lat": answer["lat"], "lng": answer["lng"]}, False
    return points.get(answer.get("start") or ""), False


def resolve_region(where: str) -> dict:
    """고른 지역. start 모양(id · label · lat · lng)으로 돌려주고, 위치는 지도 가운데로만 씁니다."""
    region = trip_data()["regions"][where]
    return {"id": where, "label": region["label"], "lat": region["lat"], "lng": region["lng"]}


def visit(place: dict, start: dict, answer: dict, labels: dict, measure: bool = True) -> dict:
    """한 양조장 카드에 필요한 것: 출발지에서의 거리 · 시간(지역이면 없음), 머무는 시간, 고른 까닭."""
    km, minutes = travel(start, place) if measure else (None, None)
    stay = CLASS_MINUTES if answer["purpose"] == "class" and "class" in place["activities"] else VISIT_MINUTES
    return {"place": place, "travel_km": km, "travel_min": minutes, "stay_min": stay, "reasons": score(place, answer, labels)[1]}


def nearby_spots(place: dict, data: dict) -> list[dict]:
    """양조장에서 가까운 명소 — 가까운 순, 같은 거리면 이름순. 양조장에서의 어림 거리 · 시간을 붙입니다."""
    ranked = sorted(data["spots"], key=lambda s: (distance_km(place["lat"], place["lng"], s["lat"], s["lng"]), s["name"]))
    out = []
    for spot in ranked[: data["spot_count"]]:
        km, minutes = travel(place, spot)
        out.append({**spot, "travel_km": km, "travel_min": minutes})
    return out


def plan(answer: dict) -> dict | None:
    """추천 한 곳 + 다른 후보. 출발지를 정할 수 없으면(모르는 출발점 id) None."""
    data = trip_data()
    by_gps = answer["where"] == "gps"
    labels = {"activity": data["activity_labels"], "drink": data["drink_type_labels"]}
    places = [{**p, "drink_types": place_drink_types(p)} for p in note.nearby_data()["places"]]
    notices = [data["notice"]]
    if by_gps:
        start, moved = resolve_start(answer)
        if start is None:
            return None
        if moved:
            notices.append(data["outside_notice"])
        reachable = places
        title = f"{start['label']}에서 가기 좋은 양조장"
    else:
        start = resolve_region(answer["where"])
        prefix = data["regions"][answer["where"]]["area_prefix"]
        reachable = [p for p in places if p["area"].startswith(prefix)]
        title = f"{start['label']} 지역에서 가기 좋은 양조장"
        if len(reachable) <= OTHER_COUNT:
            notices.append(f"{start['label']} 지역에는 운영이 확인된 양조장이 {len(reachable)}곳이에요. 다른 지역도 골라 보세요.")

    # 맞는 정도가 큰 곳 → 가까운 곳 → 이름순(결과가 늘 같도록)
    ranked = sorted(
        reachable,
        key=lambda p: (-score(p, answer, labels)[0], distance_km(start["lat"], start["lng"], p["lat"], p["lng"]), p["name"]),
    )
    pick, others = ranked[0], ranked[1 : 1 + OTHER_COUNT]
    # 고른 것과 맞지 않는 곳을 추천할 때는 까닭과 할 수 있는 일을 알려 줍니다
    where = "노트에 있는 양조장 가운데" if by_gps else "이 지역에"
    wider = "" if by_gps else " 다른 지역도 골라 보세요."
    purpose, drink = answer["purpose"], answer["drink"]
    if purpose != "any" and purpose not in pick["activities"]:
        notices.append(f"'{labels['activity'][purpose]}' 정보가 확인된 양조장이 {where} 없어요. 전화로 가능 여부를 물어보세요.{wider}")
    if drink != "any" and drink not in pick["drink_types"]:
        notices.append(f"'{labels['drink'][drink]}'를 빚는 양조장이 {where} 없어요.{wider}")

    return {
        "title": title,
        "mode": "gps" if by_gps else "region",
        "start": start,
        "pick": visit(pick, start, answer, labels, by_gps),
        "others": [visit(p, start, answer, labels, by_gps) for p in others],
        "spots": nearby_spots(pick, data),
        "spot_note": data["spot_note"],
        "notices": notices,
        "activity_labels": data["activity_labels"],
        "drink_type_labels": data["drink_type_labels"],
        "unknown_visit": data["unknown_visit"],
    }
