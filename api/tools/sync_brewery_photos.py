"""양조장 대표 사진을 한국관광공사 TourAPI 에서 찾아 data/brewery_photos.json 에 적습니다.

  python -m tools.sync_brewery_photos     (api/.env 의 TOUR_API_KEY 필요)

왜 미리 받아 두나요?
- 손님이 화면을 열 때마다 TourAPI 를 부르면 느리고, 배포 서버에도 키를 넣어야 합니다.
- 양조장은 10곳뿐이고 사진은 잘 바뀌지 않으니, 한 번 찾아 파일로 두고 서버는 파일만 읽습니다.

어떤 사진만 쓰나요?
- 이름이 맞고(띄어쓰기 · '농업회사법인' 같은 말은 빼고 비교) 우리 좌표에서 1.5km 안에 있는 TourAPI 장소의 대표 사진(firstimage)
- 공공누리 제1유형(출처표시) · 제3유형(출처표시 · 변경금지)만 — 출처를 화면에 함께 적고, 사진은 고치지 않고 그대로 씁니다
- 못 찾은 양조장은 파일에 넣지 않습니다(화면은 카카오 로드뷰로 대신 보여 줌)
"""

import json
import re
from pathlib import Path

from config import settings
from services import note
from services.nearby import distance_km
from tools.sync_spots import call_tour_api

PHOTO_FILE = Path(__file__).parent.parent / "data" / "brewery_photos.json"
JEJU_AREA_CODE = 39
MAX_KM = 1.5
LICENSES = {
    "Type1": "공공누리 제1유형(출처표시)",
    "Type3": "공공누리 제3유형(출처표시 · 변경금지)",
}
NOISE = re.compile(r"농업회사법인|주식회사|\(주\)|㈜|\s|[()\[\]·]")


def normalize(text: str) -> str:
    return NOISE.sub("", text or "")


def name_matches(place_name: str, title: str) -> bool:
    """'제주곶밭 곶밭마켓' 처럼 두 낱말인 이름은 낱말 하나라도(3글자 이상) 제목에 들어 있으면 같은 곳으로 봅니다."""
    clean_title = normalize(title)
    words = [normalize(w) for w in place_name.split()] + [normalize(place_name)]
    return any(len(w) >= 3 and (w in clean_title or clean_title in w) for w in words if w)


def pick_match(place: dict, items: list[dict]) -> dict | None:
    """후보 가운데 이름이 맞고 · 가깝고 · 사진이 있고 · 공공누리 1/3유형인 곳 중 가장 가까운 것."""
    good = []
    for item in items:
        try:
            lat, lng = float(item.get("mapy") or 0), float(item.get("mapx") or 0)
        except ValueError:
            continue
        if not (item.get("firstimage") and item.get("cpyrhtDivCd") in LICENSES and lat and lng):
            continue
        if not name_matches(place["name"], item.get("title", "")):
            continue
        km = distance_km(place["lat"], place["lng"], lat, lng)
        if km <= MAX_KM:
            good.append((km, item))
    return min(good, key=lambda pair: pair[0])[1] if good else None


def photo_entry(item: dict) -> dict:
    """화면에 보여 줄 사진 한 장 — 주소는 https 로(웹이 https 라 http 사진은 막힘)."""
    return {
        "url": re.sub(r"^http://", "https://", item["firstimage"]),
        "title": item["title"],
        "license": LICENSES[item["cpyrhtDivCd"]],
        "credit": "한국관광공사",
        "source_label": "한국관광공사 TourAPI",
        "content_id": str(item["contentid"]),
    }


def candidates(place: dict) -> list[dict]:
    """이름으로 찾은 것 + 좌표 둘레에서 찾은 것. 같은 곳이 두 번 나와도 pick_match 가 하나만 고릅니다."""
    items = []
    for word in dict.fromkeys([place["name"], *place["name"].split()]):
        items += call_tour_api("searchKeyword2", {"keyword": word, "areaCode": JEJU_AREA_CODE, "numOfRows": 20})
    items += call_tour_api(
        "locationBasedList2", {"mapX": place["lng"], "mapY": place["lat"], "radius": int(MAX_KM * 1000), "numOfRows": 50, "arrange": "E"}
    )
    return items


def main() -> int:
    if not settings.tour_api_key:
        print("TOUR_API_KEY 가 없습니다. api/.env 에 넣고 다시 실행해 주세요.")
        return 1
    photos = {}
    for place in note.nearby_data()["places"]:
        match = pick_match(place, candidates(place))
        if match:
            photos[place["id"]] = photo_entry(match)
            print(f"✓ {place['name']} ← {match['title']} ({LICENSES[match['cpyrhtDivCd']]})")
        else:
            print(f"· {place['name']} — 맞는 TourAPI 사진 없음 (로드뷰로 보여 줌)")
    PHOTO_FILE.write_text(json.dumps(photos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(photos)}곳 사진을 {PHOTO_FILE.name} 에 적었습니다.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
