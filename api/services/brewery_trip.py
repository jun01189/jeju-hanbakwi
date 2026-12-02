"""양조장 여행 코스 — 내 위치(GPS)에서 출발해, 손님이 고른 세 가지(시간 · 하고 싶은 것 · 궁금한 술)로
운영이 확인된 제주 양조장만 이어 하루(또는 반나절) 동선을 짭니다.
GPS 를 못 쓰면 고른 출발점에서, 제주 밖이면 제주국제공항에서 출발합니다.

규칙은 단순하게 둡니다.
1. 출발지를 정합니다(내 위치 → 출발점 → 제주 밖이면 공항).
2. 하고 싶은 것(체험 · 견학 · 구매)이 확인된 곳 +3, 궁금한 술을 빚는 곳 +2, 정부 선정 '찾아가는 양조장' +0.5.
3. 출발지에서 시작해 "점수 − 거리/6km" 가 가장 큰 곳을 차례로 고릅니다(가까우면서 잘 맞는 곳부터 → 섬을 가로지르지 않음).
4. 이동 시간은 직선거리 × 1.3(도로 굽음) ÷ 시속 40km 로 어림하고 5분 단위로 올립니다.
5. 한 구간이 1시간을 넘는 곳은 더 가까운 후보가 있으면 고르지 않습니다(체험이 맞아도 섬 반대편으로 가지 않게).
6. 17시가 넘어 도착하는 곳은 넣지 않습니다(작은 양조장은 대개 18시 전에 닫음). 그러면 고른 수보다 적어질 수 있어 안내합니다.
"""

import math

from services import note
from services.nearby import distance_km

STOP_COUNT = {"half": 2, "day": 3, "full": 4}
LENGTH_LABEL = {"half": "반나절", "day": "하루", "full": "하루 꽉 찬"}
START_MINUTE = 10 * 60  # 10:00 출발 — 작은 양조장은 대개 오전 10시 이후에 문을 엽니다
VISIT_MINUTES = 60
CLASS_MINUTES = 120  # 클래스는 보통 2시간 안팎
LUNCH_MINUTES = 60
ROAD_FACTOR = 1.3
SPEED_KMH = 40
DISTANCE_WEIGHT_KM = 6  # 점수 1점 = 6km 더 가도 괜찮다는 뜻 (체험이 맞으면 18km까지 돌아감)
LAST_ARRIVAL = 17 * 60
MAX_LEG_MINUTES = 60  # 한 번에 1시간 넘게 달리는 곳은, 더 가까운 곳이 있으면 고르지 않습니다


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
    if place["visiting"]:
        points += 0.5
        reasons.append("정부 선정 '찾아가는 양조장'")
    return points, reasons


def travel(a: dict, b: dict) -> tuple[float, int]:
    """두 곳 사이의 어림 도로 거리(km)와 이동 시간(분, 5분 단위 올림)."""
    km = distance_km(a["lat"], a["lng"], b["lat"], b["lng"]) * ROAD_FACTOR
    minutes = max(5, math.ceil(km / SPEED_KMH * 60 / 5) * 5)
    return round(km, 1), minutes


def clock(minute: int) -> str:
    return f"{minute // 60:02d}:{minute % 60:02d}"


def region_of(stops: list[dict]) -> str:
    """코스 이름에 쓸 지역 — 정류장이 가장 많이 속한 권역(제주시 · 동부 · 서부 · 남부)."""
    regions = [s["place"]["area"].split(" · ")[0] for s in stops]
    return max(set(regions), key=lambda r: (regions.count(r), -regions.index(r)))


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


def plan(answer: dict) -> dict | None:
    """조건에 맞는 코스. 출발지를 정할 수 없으면(모르는 출발점 id) None."""
    data = trip_data()
    start, moved = resolve_start(answer)
    if start is None:
        return None
    labels = {"activity": data["activity_labels"], "drink": data["drink_type_labels"]}
    left = [{**p, "drink_types": place_drink_types(p)} for p in note.nearby_data()["places"]]

    # 가까우면서 잘 맞는 곳부터 하나씩 고르며 바로 시간표를 붙입니다 — 같은 점수면 이름순(결과가 늘 같도록)
    wanted = STOP_COUNT[answer["length"]]
    stops, now, here, total_km, lunch_done = [], START_MINUTE, start, 0.0, answer["length"] == "half"
    while left and len(stops) < wanted:
        near = [p for p in left if travel(here, p)[1] <= MAX_LEG_MINUTES] or left
        place = max(
            near,
            key=lambda p: (score(p, answer, labels)[0] - distance_km(here["lat"], here["lng"], p["lat"], p["lng"]) / DISTANCE_WEIGHT_KM, p["name"]),
        )
        km, minutes = travel(here, place)
        if now + minutes > LAST_ARRIVAL:
            break
        left.remove(place)
        now += minutes
        total_km += km
        stay = CLASS_MINUTES if answer["purpose"] == "class" and "class" in place["activities"] else VISIT_MINUTES
        arrive, leave = now, now + stay
        now = leave
        stops.append(
            {
                "place": place,
                "arrive": clock(arrive),
                "leave": clock(leave),
                "stay_min": stay,
                "travel_km": km,
                "travel_min": minutes,
                "reasons": score(place, answer, labels)[1],
                "lunch_after": False,
            }
        )
        here = place
        # 정오를 넘겨 나왔고 아직 더 갈 곳이 있으면 점심(마지막 곳 뒤에는 넣지 않음)
        if not lunch_done and leave >= 12 * 60 and len(stops) < wanted:
            stops[-1]["lunch_after"] = True
            now += LUNCH_MINUTES
            lunch_done = True
    if stops and stops[-1]["lunch_after"]:  # 시간이 모자라 뒤 정류장이 빠졌으면 점심 표시도 거둡니다
        stops[-1]["lunch_after"] = False
        now -= LUNCH_MINUTES

    back_km, back_min = travel(here, start) if stops else (0.0, 0)
    notices = [data["notice"]]
    if moved:
        notices.append(data["outside_notice"])
    purpose = answer["purpose"]
    if purpose != "any" and not any(purpose in s["place"]["activities"] for s in stops):
        notices.append(f"이 코스에는 '{labels['activity'][purpose]}' 정보가 확인된 양조장이 없어요. 전화로 가능 여부를 물어보세요.")
    if len(stops) < wanted:
        notices.append(f"17시 전에 닿을 수 있는 곳만 넣어 {len(stops)}곳으로 줄였어요.")

    return {
        "title": f"{start['label']}에서 출발하는 {region_of(stops) if stops else '제주'} 양조장 {LENGTH_LABEL[answer['length']]} 코스",
        "start": start,
        "stops": stops,
        "back_km": back_km,
        "back_min": back_min,
        "end_time": clock(now + back_min),
        "total_km": round(total_km + back_km, 1),
        "notices": notices,
        "activity_labels": data["activity_labels"],
        "drink_type_labels": data["drink_type_labels"],
        "unknown_visit": data["unknown_visit"],
    }
