"""술길 안내 챗봇 — "이 술 서귀포 근처에서 살 수 있어?" 같은 물음에 노트 자료만으로 답합니다.

AI 를 쓰지 않는 규칙 방식입니다. 질문 글에서 세 가지만 찾습니다.
1. 술 이름 — 노트에 있는 술(취향 찾기 술 · 양조장이 빚는 술). 없으면 화면이 보내 준 '보던 술'.
2. 동네 — data 의 guide.areas 이름. 없으면 화면이 보내 준 내 위치(GPS).
3. 하려는 일 — 구매(buy) · 체험(visit) · 위치(where).
그다음 양조장 자료(양조장 여행과 같은 것)와 판매처 추천(services/sellers.py)으로 답을 만듭니다.
자료에 없는 것(가게 재고 · 체험 예약)은 지어내지 않고 "전화로 확인"이라고 답합니다.
"""

from services import brewery_trip, note, sellers
from services.brewery_trip import nearby_spots, travel

# 하려는 일을 알아보는 낱말. 앞에 있는 일이 먼저 잡힙니다(체험 낱말이 있으면 '양조장'이 있어도 체험).
INTENT_WORDS = {
    # 관광지가 맨 앞: "오메기술 파는 곳 근처 관광지"는 '파는'이 있어도 관광지를 묻는 것
    "spots": ("관광지", "명소", "볼거리", "볼 만한", "가볼", "가 볼", "구경", "여행지", "놀 곳", "놀거리"),
    "visit": ("체험", "시음", "투어", "견학", "예약", "클래스", "빚기", "방문"),
    "buy": ("살 수", "살 곳", "어디서 사", "사요", "사려", "사고", "살까", "사러", "구매", "구입", "파는", "판매", "가게", "바틀샵"),
    "where": ("어디", "위치", "양조장", "만드는", "빚는", "주소"),
}
VISIT_ACTIVITIES = ("tasting", "class", "tour")  # 체험으로 셀 수 있는 것
LIMIT = 3


def has_final(word: str) -> bool:
    """마지막 글자에 받침이 있는지. 한글이 아니면 있다고 봅니다."""
    last = word[-1] if word else ""
    return not "가" <= last <= "힣" or (ord(last) - ord("가")) % 28 > 0


def copula(word: str) -> str:
    """'이에요'/'예요' — 받침 있으면 '이에요'."""
    return "이에요" if has_final(word) else "예요"


def subject(word: str) -> str:
    """'이'/'가'"""
    return "이" if has_final(word) else "가"


def guide_data() -> dict:
    return note.load_data()["guide"]


def info() -> dict:
    data = guide_data()
    return {key: data[key] for key in ("greeting", "examples", "notice", "privacy")}


def squash(text: str) -> str:
    """띄어쓰기를 빼고 비교합니다. '맑은 바당'도 '맑은바당'으로 찾게. 영어 동네 이름('Seogwipo')은 대소문자를 가리지 않게."""
    return "".join(text.split()).lower()


def breweries() -> list[dict]:
    return note.nearby_data()["places"]


def drink_makers() -> dict[str, str]:
    """술 이름 → 만드는 곳. 취향 찾기 술(maker)과 양조장 자료(drinks)를 합칩니다."""
    makers = {}
    for category in note.finder_data()["categories"]:
        for drink in category["drinks"]:
            makers.setdefault(drink["name"], drink.get("maker") or "")
    for place in breweries():
        for name in place["drinks"]:
            makers[name] = makers.get(name) or place["name"]
    return makers


def find_drink(text: str) -> str | None:
    """질문 글에 든 술 이름. 긴 이름부터 봐서 '오메기 맑은술'이 '오메기술'보다 먼저 잡히게."""
    plain = squash(text)
    for name in sorted(drink_makers(), key=len, reverse=True):
        if squash(name) in plain:
            return name
    return None


def find_area(text: str) -> dict | None:
    plain = squash(text)
    for area in guide_data()["areas"]:
        if any(squash(word) in plain for word in area["words"]):
            return {"lat": area["lat"], "lng": area["lng"], "label": area["label"]}
    return None


def find_intent(text: str) -> str | None:
    for intent, words in INTENT_WORDS.items():
        if any(word in text for word in words):
            return intent
    return None


def makers_of(drink: str) -> list[dict]:
    return [p for p in breweries() if drink in p["drinks"]]


def can_buy_at(place: dict) -> bool:
    """양조장에서 직접 살 수 있다고 확인된 곳 — 판매처 자료의 양조장 직판이거나, 활동에 '술 구매'가 있는 곳."""
    return place["id"] in sellers.sellers_data()["brewery_shops"] or "shop" in place["activities"]


def brewery_card(place: dict, origin: dict | None) -> dict:
    labels = note.load_data()["brewery_trip"]["activity_labels"]
    km, minutes = travel(origin, place) if origin else (None, None)
    return {
        "id": place["id"],
        "name": place["name"],
        "area": place["area"],
        "address": place["address"],
        "phone": place["phone"],
        "lat": place["lat"],
        "lng": place["lng"],
        "visiting": place["visiting"],
        "activities": [labels[a] for a in place["activities"] if a in labels],
        "closed_days": place["closed_days"],
        "can_buy": can_buy_at(place),
        "distance_km": km,
        "travel_min": minutes,
        "booking": guide_data()["booking"],
        "source": place.get("visit_source") or {"label": place["source_label"], "url": place["source_url"]},
    }


def by_travel(places: list[dict], origin: dict | None) -> list[dict]:
    if not origin:
        return places
    return sorted(places, key=lambda p: travel(origin, p)[1])


def visit_places(origin: dict | None) -> list[dict]:
    """체험할 수 있는 양조장 — 시음 · 클래스 · 견학이 있거나 '찾아가는 양조장'인 곳."""
    found = [p for p in breweries() if p["visiting"] or any(a in VISIT_ACTIVITIES for a in p["activities"])]
    return by_travel(found, origin)[:LIMIT]


def spot_card(spot: dict, anchor: dict | None) -> dict:
    """관광지 카드. anchor(기준 장소)가 있으면 거기서 차로 걸리는 시간을 붙입니다."""
    minutes = travel(anchor, spot)[1] if anchor else None
    return {
        "id": spot["id"], "name": spot["name"], "area": spot["area"], "intro": spot["intro"],
        "lat": spot["lat"], "lng": spot["lng"],
        "from_name": (anchor.get("name") or anchor.get("label") or "내 위치") if anchor else None,
        "travel_min": minutes,
    }


def spots_near(anchor: dict) -> list[dict]:
    """기준 장소에서 가까운 관광지 세 곳 — 양조장 여행과 같은 자료 · 같은 셈."""
    return [spot_card(s, anchor) for s in nearby_spots(anchor, brewery_trip.trip_data())][:LIMIT]


def spot_anchor(drink: str | None, cards: list[dict], origin: dict | None) -> dict | None:
    """관광지를 찾을 기준 장소: 그 술을 직접 파는 양조장 → 빚는 양조장 → 동네 근처 판매처 → 동네."""
    if cards:
        return next((c for c in cards if c["can_buy"]), cards[0])
    if origin:
        nearest = sellers.recommend(origin["lat"], origin["lng"], [drink] if drink else [], 1)["sellers"]
        if drink and nearest:  # 술을 물었으면 그 술을 살 만한 가까운 가게 근처
            return nearest[0]
        return {"lat": origin["lat"], "lng": origin["lng"], "label": origin.get("label")}
    return None


def brewery_sentence(drink: str, maker: str, cards: list[dict]) -> str:
    if not cards:
        if maker:
            return f"{drink}{sellers.object_particle(drink)} 빚는 곳은 {maker}인데, 노트에 위치 자료가 없어요."
        return f"{drink}{sellers.object_particle(drink)} 빚는 곳은 노트 자료에 없어요."
    card = cards[0]
    parts = [f"{drink}{sellers.object_particle(drink)} 빚는 곳은 {card['area']}의 {card['name']}{copula(card['name'])}."]
    if card["activities"]:
        parts.append(f"할 수 있는 것: {' · '.join(card['activities'])}.")
    elif card["visiting"]:
        parts.append("'찾아가는 양조장'으로 지정된 곳이에요.")
    else:
        parts.append("방문 · 체험 여부는 자료에 없어 전화로 확인해 주세요.")
    if card["closed_days"]:
        parts.append(f"쉬는 날: {', '.join(card['closed_days'])}요일.")
    return " ".join(parts)


def gps_origin(lat: float, lng: float, label: str | None) -> dict:
    """GPS 출발점. 제주 밖이면 양조장 여행과 같이 제주국제공항에서 출발합니다.
    육지 좌표 그대로 재면 '차로 355분' 같은 엉뚱한 답이 나오고, AI 는 위치를 모른다고 답하기도 해서입니다."""
    start, outside = brewery_trip.resolve_start({"lat": lat, "lng": lng})
    if outside:
        return {"lat": start["lat"], "lng": start["lng"], "label": start["label"], "outside": True}
    return {"lat": lat, "lng": lng, "label": label}


def notice_for(origin: dict | None) -> str:
    """기본 안내 + 제주 밖이라 공항에서 잰 경우 그 사실."""
    notice = guide_data()["notice"]
    if origin and origin.get("outside"):
        notice = f"{brewery_trip.trip_data()['outside_notice']} {notice}"
    return notice


def answer(message: str, drink: str | None = None, lat: float | None = None, lng: float | None = None,
           label: str | None = None) -> dict:
    data = guide_data()
    asked_drink = find_drink(message)
    drink_name = asked_drink or (drink if drink in drink_makers() else None)
    origin = find_area(message)
    if not origin and lat is not None and lng is not None:
        origin = gps_origin(lat, lng, label)
    intent = find_intent(message) or ("buy" if origin else "where" if drink_name else None)
    maker = drink_makers().get(drink_name, "") if drink_name else None

    lines, cards, shops, spots, suggestions = [], [], [], [], []

    if drink_name:
        cards = [brewery_card(p, origin) for p in by_travel(makers_of(drink_name), origin)]
    if intent == "spots":
        anchor = spot_anchor(drink_name, cards, origin)
        if anchor:
            spots = spots_near(anchor)
            name = anchor.get("name") or anchor.get("label") or "내 위치"
            if drink_name and cards:
                where = f"{name}({anchor['area']})"
                verb = "살 수 있는" if anchor["can_buy"] else "빚는"  # 직접 판다고 확인되지 않은 곳은 '빚는'
                lines.append(f"{drink_name}{sellers.object_particle(drink_name)} {verb} {where} 근처에서 가 볼 만한 곳이에요.")
            else:
                lines.append(f"{name} 근처에서 가 볼 만한 곳이에요.")
            if "id" in anchor:  # 기준이 양조장 · 가게일 때만
                lines.append(f"{name}에 들를 때는 영업 여부를 전화로 먼저 확인해 주세요.")
        else:
            lines.append("어느 양조장이나 동네 근처인지 알려 주세요. 예: '오메기술 파는 곳 근처 관광지', '애월 근처 볼거리'.")
            suggestions += ["오메기술 파는 곳 근처 관광지", "애월 근처 볼거리"]
    elif intent == "visit":
        if drink_name and cards:
            lines.append(brewery_sentence(drink_name, maker, cards))
            if not cards[0]["activities"] and not cards[0]["visiting"]:
                cards += [brewery_card(p, origin) for p in visit_places(origin) if p["id"] != cards[0]["id"]][:2]
                lines.append("체험할 수 있다고 확인된 다른 양조장도 함께 보여 드려요.")
        else:
            cards = [brewery_card(p, origin) for p in visit_places(origin)]
            where = f"{origin['label'] or '내 위치'}에서 가까운 " if origin else ""
            lines.append(f"{where}체험 · 견학할 수 있다고 확인된 양조장이에요.")
        lines.append(data["booking"])
    elif intent == "buy":
        if drink_name:
            lines.append(brewery_sentence(drink_name, maker, cards))
            if cards and cards[0]["can_buy"]:
                lines.append(f"{cards[0]['name']}에서 직접 살 수 있다고 확인돼 있어요.")
        if origin:
            found = sellers.recommend(origin["lat"], origin["lng"], [drink_name] if drink_name else [], LIMIT,
                                      origin.get("label"))
            shops = found["sellers"]
            where = origin["label"] or "내 위치"
            lines.append(f"{where}에서 가까운 전통주 가게 · 양조장 직판 {len(shops)}곳이에요.")
            if drink_name and not any(s["matched"] for s in shops):
                lines.append(f"가게마다 {drink_name}{subject(drink_name)} 있는지는 자료에 없어요. 가기 전에 전화로 확인해 주세요.")
        else:
            lines.append("어느 근처에서 찾을지 알려 주세요. 동네 이름(예: 서귀포)을 쓰거나 '내 위치 쓰기'를 켜 주세요.")
            suggestions.append(f"{drink_name + ' ' if drink_name else ''}서귀포 근처에서 살 수 있는 곳")
    elif intent == "where" and drink_name:
        lines.append(brewery_sentence(drink_name, maker, cards))
    elif intent == "where":
        cards = [brewery_card(p, origin) for p in by_travel(breweries(), origin)[:LIMIT]]
        where = f"{origin['label'] or '내 위치'}에서 가까운" if origin else "노트에 있는 제주"
        lines.append(f"{where} 양조장이에요.")
    else:
        lines.append("술 이름이나 동네를 함께 물어봐 주세요. 예를 들어 이렇게요.")
        suggestions += data["examples"][:3]

    if drink_name and intent != "buy":
        suggestions.append(f"{drink_name} 서귀포 근처에서 살 수 있는 곳")
    if drink_name and intent != "visit":
        suggestions.append(f"{drink_name} 양조장 체험할 수 있어?")
    if drink_name and intent != "spots":
        suggestions.append(f"{drink_name} 파는 곳 근처 관광지")

    return {
        "reply": " ".join(lines),
        "drink": drink_name,
        "maker": maker or None,
        "intent": intent,
        "origin": origin,
        "breweries": cards[:LIMIT],
        "sellers": shops,
        "spots": spots,
        "suggestions": list(dict.fromkeys(suggestions))[:3],
        "notice": notice_for(origin),
    }
