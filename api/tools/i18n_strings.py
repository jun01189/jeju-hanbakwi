"""번역이 빠진 서버 글 찾기. note.json 에 새 자료를 넣거나 새 주소를 만들면 실행합니다.

/note 주소들을 (실제 서버 없이) 여러 답으로 불러 보고, 응답에 나오는 한국어 글 가운데
data/i18n/<언어>.json 에 없는 것을 보여 줍니다. 번역하지 않는 칸(services/i18n.py 의 KEEP_KEYS)은 뺍니다.

api 폴더에서 실행합니다.

  python -m tools.i18n_strings              언어마다 빠진 글 수와 앞의 몇 개
  python -m tools.i18n_strings --out x.json 빠진 글을 { "한국어": "" } 모양으로 저장(번역해서 data/i18n 에 옮기기)

술 · 양조장 · 가게 · 명소 이름은 번역 칸에 원어를 그대로 적습니다(값으로 다시 쓰이므로).
pytest(test_i18n.py)가 같은 검사를 해서, 번역이 빠지면 테스트가 실패합니다.
"""

import argparse
import json
import re
import sys

from fastapi.testclient import TestClient

from services import i18n

HANGUL = re.compile(r"[가-힣]")
AROMAS = ["상관없음", "과일·꽃", "곡물·누룩", "허브·약초·커피", "깔끔"]


def visible_strings(value, key: str | None = None, found: set[str] | None = None) -> set[str]:
    """응답에서 번역할 한국어 글만 모읍니다(KEEP_KEYS 칸은 뺌)."""
    found = set() if found is None else found
    if i18n.kept(key, value):
        return found
    if isinstance(value, str):
        if HANGUL.search(value):
            found.add(value)
    elif isinstance(value, list):
        for item in value:
            visible_strings(item, key, found)
    elif isinstance(value, dict):
        for k, item in value.items():
            visible_strings(item, k, found)
    return found


def collect(client: TestClient) -> set[str]:
    """화면이 부르는 /note 주소를 여러 답으로 불러 보고 나오는 글을 모두 모읍니다."""
    found: set[str] = set()
    grab = lambda response: visible_strings(response.json(), None, found)  # noqa: E731
    for path in ("", "/products", "/taste", "/shops", "/shops/nearby", "/guide", "/brewery", "/brewery-trip", "/festivals"):
        grab(client.get(f"/note{path}"))
    for product in client.get("/note/products").json():
        grab(client.get(f"/note/products/{product['id']}"))

    # 취향 찾기 → 그 결과 술로 판매처 찾기
    starts = client.get("/note/shops/nearby").json()["start_points"]
    for abv in range(1, 6):
        for aroma in AROMAS:
            for level in (0, 3, 5):
                result = client.post("/note/taste", json={"sweet": level, "sour": 5 - level, "body": level, "intensity": 2,
                                                         "abv": abv, "aroma": aroma})
                grab(result)
                names = [drink["name"] for drink in result.json()["drinks"]]
                start = starts[(abv + level) % len(starts)]
                grab(client.post("/note/shops/nearby", json={"lat": start["lat"], "lng": start["lng"], "drinks": names,
                                                             "label": start["label"]}))

    # 양조장 여행: 지역마다, 그리고 출발점(GPS 대신)마다
    trip_starts = client.get("/note/brewery-trip").json()["start_points"]
    for purpose in ("class", "tour", "any"):
        for drink in ("takju", "yakju", "spirit", "fruit", "any"):
            for where in ("jeju-city", "east", "west", "south"):
                grab(client.post("/note/brewery-trip", json={"where": where, "purpose": purpose, "drink": drink}))
            for start in trip_starts:
                grab(client.post("/note/brewery-trip", json={"where": "gps", "start": start["id"], "purpose": purpose,
                                                             "drink": drink}))
    return found


def missing(found: set[str], lang: str) -> list[str]:
    table = i18n.table(lang)
    return sorted(text for text in found if text not in table)


def main() -> int:
    parser = argparse.ArgumentParser(description="번역이 빠진 서버 글 찾기")
    parser.add_argument("--out", help="빠진 글을 저장할 JSON 파일")
    args = parser.parse_args()

    import main as app_main  # api 폴더에서 실행할 때만 불러옵니다
    from config import settings
    settings.supabase_url = ""  # 파일 자료(note.json)만 봅니다 — 관리자가 고친 값(DB)은 번역 대상이 아님
    found = collect(TestClient(app_main.app))
    gaps: dict[str, list[str]] = {lang: missing(found, lang) for lang in i18n.LANGS if lang != i18n.DEFAULT_LANG}
    print(f"번역할 글 {len(found)}개")
    for lang, texts in gaps.items():
        print(f"- {lang}: 빠진 글 {len(texts)}개", *[f"    {t[:60]}" for t in texts[:10]], sep="\n")
    if args.out:
        everything = sorted({t for texts in gaps.values() for t in texts})
        with open(args.out, "w", encoding="utf-8") as file:
            json.dump({text: "" for text in everything}, file, ensure_ascii=False, indent=1)
        print(f"저장: {args.out}")
    return 1 if any(gaps.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
