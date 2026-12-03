"""술 사기 — 취향으로 찾기에서 나온 술을, 내 위치(GPS) 근처에서 살 수 있는 곳.

양조장 체험은 '양조장 여행'(services/brewery_trip.py)이 맡고, 여기는 "어디서 살 수 있나"만 봅니다.
data 에는 판매처 30곳(가게 26 + 직접 살 수 있는 양조장 4)이 있지만, 추천은 제주 전통주를 확실히 살 수 있는 곳만 합니다.
(바틀샵 · 와인샵 · 수제맥주 가게는 제주 술이 있는지 확실하지 않아 추천하지 않고 자료로만 둡니다)

규칙은 단순하게 둡니다.
1. 후보: 제주 전통주를 판다고 확인된(jeju_sool) 전통주 가게 · 양조장 직판만.
2. 차로 걸리는 시간을 양조장 여행과 같은 셈(직선 × 1.3 ÷ 시속 40km)으로 어림합니다.
3. 취향 술을 빚는 양조장은 20분만큼 가깝게 셉니다 — 조금 멀어도 그 술을 직접 살 수 있는 곳이 앞에 오도록.
4. 그렇게 센 시간이 짧은 순서로 세 곳. 화면에는 실제 이동 시간을 보여 줍니다.
"""

from services import note
from services.brewery_trip import travel
from services.nearby import distance_km

BONUS_MATCHED = 20  # 취향 술을 빚는 양조장에서 직접
RECOMMEND_KINDS = ("brewery", "sool")  # 추천하는 종류: 양조장 직판 · 전통주 가게


def sellers_data() -> dict:
    return note.load_data()["shops"]["sellers"]


def brewery_shop(place: dict) -> dict:
    """양조장 자료(양조장 여행과 같은 것)를 판매처 모양으로. 빚는 술이 곧 파는 술입니다."""
    source = place.get("visit_source") or {"label": place["source_label"], "url": place["source_url"]}
    return {
        "id": place["id"],
        "name": place["name"],
        "kind": "brewery",
        "area": place["area"],
        "address": place["address"],
        "phone": place["phone"],
        "lat": place["lat"],
        "lng": place["lng"],
        "jeju_sool": True,
        "note": "빚는 술을 양조장에서 직접 살 수 있어요",
        "drinks": place["drinks"],
        "kakao_url": None,
        "source": source,
    }


def all_sellers() -> list[dict]:
    data = sellers_data()
    breweries = {p["id"]: p for p in note.nearby_data()["places"]}
    return data["places"] + [brewery_shop(breweries[i]) for i in data["brewery_shops"]]


def recommendable() -> list[dict]:
    """추천 후보 — 제주 전통주를 판다고 확인된 전통주 가게 · 양조장 직판만."""
    return [s for s in all_sellers() if s["kind"] in RECOMMEND_KINDS and s["jeju_sool"]]


def object_particle(word: str) -> str:
    """'을'/'를' — 마지막 글자에 받침이 있으면 '을'. 한글이 아니면 '을(를)'."""
    last = word[-1] if word else ""
    if not "가" <= last <= "힣":
        return "을(를)"
    return "을" if (ord(last) - ord("가")) % 28 else "를"


def reasons(seller: dict, matched: list[str]) -> list[str]:
    if matched:
        names = ", ".join(matched)
        return [f"취향 술 {names}{object_particle(names)} 빚는 곳"]
    if seller["kind"] == "brewery":
        return ["제주 술을 빚어 파는 양조장"]
    return ["제주 전통주를 파는 가게"]


def recommend(lat: float, lng: float, drinks: list[str], limit: int = 3, origin_label: str | None = None) -> dict:
    data = sellers_data()
    nearby = note.nearby_data()
    center = nearby["jeju_center"]
    here = {"lat": lat, "lng": lng}
    wanted = set(drinks)
    ranked = []
    for seller in recommendable():
        km, minutes = travel(here, seller)
        matched = [d for d in seller["drinks"] if d in wanted]
        ranked.append({
            **seller,
            "distance_km": km,
            "travel_min": minutes,
            "matched": matched,
            "reasons": reasons(seller, matched),
            "_rank": minutes - (BONUS_MATCHED if matched else 0),
        })
    ranked.sort(key=lambda s: (s["_rank"], s["travel_min"], s["name"]))
    return {
        "origin": {"lat": lat, "lng": lng, "label": origin_label},
        "outside_jeju": distance_km(lat, lng, center["lat"], center["lng"]) > nearby["outside_km"],
        "sellers": [{k: v for k, v in s.items() if k != "_rank"} for s in ranked[:limit]],
        "total": len(ranked),
        "kind_labels": data["kind_labels"],
        "notice": data["notice"],
        "source_note": data["source_note"],
    }


def info() -> dict:
    data = sellers_data()
    nearby = note.nearby_data()
    return {
        "start_points": nearby["start_points"],
        "kind_labels": data["kind_labels"],
        "notice": data["notice"],
        "source_note": data["source_note"],
        "privacy": nearby["privacy"],
        "total": len(recommendable()),
        # 찾기 전에도 어떤 곳을 추천하는지 보여 주려고 이름 · 지역 · 종류만
        "picks": [{key: s[key] for key in ("id", "name", "area", "kind")} for s in recommendable()],
    }
