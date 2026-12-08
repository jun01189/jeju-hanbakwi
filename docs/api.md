# API 명세 — 제주 한 바퀴

웹(Next.js)과 앱(Flutter)이 함께 쓰는 약속입니다. 서버(FastAPI)는 이 문서대로 응답합니다.

- 로컬 주소: `http://localhost:8000` (안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`)
- 직접 눌러 보기: `http://localhost:8000/docs`
- 모든 응답은 JSON, 오류는 `{ "detail": "설명" }`
- 로그인이 필요한 주소는 `Authorization: Bearer <Supabase 액세스 토큰>` 헤더가 있어야 하고, 없거나 틀리면 `401`

## 자료 모양

### Spot (관광지)

```json
{
  "id": 1,
  "title": "성산일출봉",
  "category": "관광지",
  "area": "동부",
  "address": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
  "lat": 33.4581,
  "lng": 126.9426,
  "image_url": null,
  "image_credit": null,
  "image_source_url": null,
  "overview": "긴 소개 글",
  "one_liner": "한 줄 소개",
  "theme_tags": ["오름", "바다", "사진"],
  "indoor": false
}
```

- `image_url` 은 `null` 일 수 있습니다(화면은 대체 그림을 보여 줍니다). 값이 있으면 항상 `http` 로 시작하는 완성된 주소입니다. 우리 서버에 있는 사진은 요청이 들어온 서버 주소가 앞에 붙어 옵니다(예: `http://localhost:8000/photos/S001.jpg`, 에뮬레이터에서는 `http://10.0.2.2:8000/photos/S001.jpg`).
- `image_credit` 은 사진의 저작자와 라이선스입니다(예: `"홍길동 · CC BY-SA 4.0"`). 값이 있으면 **상세 화면의 사진 아래에 반드시 보여 줍니다.** `image_source_url` 이 있으면 그 글자를 원본 쪽으로 가는 링크로 만듭니다. 둘 다 `null` 일 수 있습니다.
- `category`: 관광지 · 문화시설 · 축제 · 레포츠 · 쇼핑 · 음식점
- `area`: 제주시 · 서귀포시 · 동부 · 서부

### Itinerary (일정)

```json
[
  {
    "day": 1,
    "date": "2026-12-01",
    "weather": "비",
    "items": [
      { "time": "오전", "spot_id": 12, "title": "아쿠아플라넷 제주", "reason": "비가 와도 즐길 수 있는 실내 코스" }
    ]
  }
]
```

- `time`: 오전 · 점심 · 오후 · 저녁
- `date`, `weather` 는 `null` 일 수 있습니다.

## 주소 목록

| 방법 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | - | `{ "status": "ok" }` |
| GET | `/status` | - | 무엇이 연결됐는지 (운영 확인용) |
| GET | `/meta` | - | 화면에서 쓰는 선택지 |
| GET | `/spots` | - | 관광지 목록 |
| GET | `/spots/{id}` | - | 관광지 한 곳 (없으면 404) |
| GET | `/weather` | - | 제주시·서귀포시 오늘부터 4일 날씨 |
| POST | `/agent/plan` | - | AI 일정 짜기 |
| GET | `/me` | 필요 | 로그인한 사용자 |
| GET | `/me/favorites` | 필요 | 찜한 관광지 목록 |
| POST | `/me/favorites` | 필요 | 찜 추가 |
| DELETE | `/me/favorites/{spot_id}` | 필요 | 찜 삭제 |
| GET | `/me/trips` | 필요 | 저장한 일정 목록 |
| POST | `/me/trips` | 필요 | 일정 저장 |
| DELETE | `/me/trips/{id}` | 필요 | 일정 삭제 |
| GET | `/admin/overview` | 관리자 | 관리자 상태판 — 연결 상태 · 자료 수 · 손봐야 할 곳 (DB 없이도 됨) |
| GET | `/admin/places` | 관리자 | 사이트에 보이는 양조장 · 판매처 · 명소(note.json) 전체와 손볼 점 (DB 없이도 됨) |
| GET · POST · DELETE | `/admin/note-edits` | 관리자 | 노트 자료 고치기 · 고친 목록 · 되돌리기 (DB 필요, `005_note_edits.sql`) |
| POST | `/admin/assistant` | 관리자 | AI 도우미 — 손볼 곳 정리 · 고치기 제안(저장은 하지 않음) |
| GET | `/admin/users` · PATCH `/admin/users/{id}` | 관리자 | 사용자 목록 · 이용 정지 (DB 필요) |
| GET · POST | `/admin/spots` · PATCH `/admin/spots/{id}` | 관리자 | DB 관광지(spots 표) 목록 · 추가 · 수정 · 숨김 (DB 필요, 지금 웹 관리자 화면에서는 쓰지 않음) |
| GET | `/admin/ai-usage` | 관리자 | AI 사용량 (DB 필요) |

### GET /status

배포한 뒤 문제가 생기면 가장 먼저 여는 주소입니다. 키 값은 나오지 않고 "있다/없다"만 나옵니다.

```json
{ "database": "ok", "spots": 68, "ai": "ai", "login": "on", "photos": 55, "kakao": "on" }
```

- `kakao`: 서버에 카카오 REST 키(`KAKAO_REST_API_KEY`)가 있고 모양이 맞으면(영문 · 숫자만) `on`. 한글 · 따옴표가 섞인 값은 `off` — 관리자 AI 도우미가 전화번호를 카카오맵에서 찾아올 수 있음.
- `database`: `ok` 또는 `error`(DB 주소·키가 비었거나 틀렸거나 테이블이 없음). `error` 면 `spots` 는 `null`. DB 설정이 비어 있어도 500 이 아니라 200 + `error` 로 답합니다.
- `spots`: 관광지 수. `0` 이면 데이터를 아직 넣지 않은 것.
- `ai`: `ai`(AI 키가 있어 AI 로 일정을 짬) 또는 `rule`(키가 없어 규칙으로만 짬).
- `login`: `on` 또는 `off`(Supabase 설정이 비어 있음).
- `photos`: 서버에 들어 있는 사진 수.

### GET /meta

```json
{
  "themes": ["바다", "오름", "숲", "폭포", "박물관", "체험", "카페", "시장", "역사", "아이와", "사진", "드라이브"],
  "areas": ["제주시", "서귀포시", "동부", "서부"],
  "categories": ["관광지", "문화시설", "축제", "레포츠", "쇼핑", "음식점"]
}
```

### GET /spots

쿼리(모두 선택):

| 이름 | 예 | 뜻 |
|---|---|---|
| `q` | `폭포` | 이름·한 줄 소개에서 찾기 |
| `theme` | `바다` | 테마 태그 하나 |
| `area` | `동부` | 지역 |
| `category` | `관광지` | 분류 |
| `indoor` | `true` / `false` | 실내 / 실외 |
| `page` | `1` | 쪽 번호(1부터) |
| `size` | `20` | 한 쪽 개수(1~50, 기본 20) |

응답:

```json
{ "items": [ Spot, ... ], "total": 42, "page": 1, "size": 20 }
```

### GET /weather

```json
{
  "rainy_today": true,
  "message": "오늘 제주는 비 소식이 있어요. 실내 코스를 추천해요.",
  "areas": [
    {
      "area": "제주시",
      "days": [
        { "date": "2026-12-01", "label": "비", "icon": "rain", "temp_min": 8.1, "temp_max": 12.4, "rain_prob": 80 }
      ]
    },
    { "area": "서귀포시", "days": [ ... ] }
  ]
}
```

- `icon`: `sun` · `cloud` · `rain` · `snow` · `fog`
- `days` 는 오늘부터 4일. 날씨 서비스가 응답하지 않으면 `503`.

### POST /agent/plan

요청:

```json
{ "message": "부모님과 2박 3일, 많이 걷지 않는 코스", "days": 2, "companions": "부모님", "start_date": "2026-12-01" }
```

- `message` 필수(1~500자). `days` 1~3(기본 2). `companions`, `start_date` 는 선택.

응답:

```json
{
  "mode": "ai",
  "answer": "짧은 설명 글",
  "itinerary": [ ... Itinerary ... ],
  "sources": [ Spot, ... ]
}
```

- `mode`: `ai`(AI 가 짠 일정) 또는 `rule`(AI 를 쓸 수 없을 때 규칙으로 짠 일정). 화면은 `rule` 일 때 "간단 추천" 표시를 붙입니다.
- `sources` 는 일정에 나온 관광지입니다. 일정의 `spot_id` 는 항상 `sources` 안에 있습니다.
- 하루 안의 항목은 오전 → 점심 → 오후 → 저녁 순으로 옵니다.
- 글에서 말한 관광지는 먼저 넣습니다(규칙 방식은 하루 3곳까지). 다 넣지 못하면 `answer` 에 넣지 못한 곳을 적어 줍니다.

### GET /me

```json
{ "id": "사용자 UUID", "email": "user@example.com" }
```

### 찜

- `GET /me/favorites` → `[ Spot, ... ]` (최근에 찜한 순)
- `POST /me/favorites` 요청 `{ "spot_id": 12 }` → `201` `{ "spot_id": 12 }` (이미 찜했어도 201, 없는 관광지면 404)
- `DELETE /me/favorites/12` → `204` (본문 없음)

### 저장한 일정

- `GET /me/trips` → `[ { "id": 3, "title": "부모님과 제주", "itinerary": [ ... ], "created_at": "2026-12-01T03:00:00+00:00" } ]`
- `POST /me/trips` 요청 `{ "title": "부모님과 제주", "itinerary": [ ... ] }` → `201` 저장된 일정
- `DELETE /me/trips/3` → `204` (내 일정이 아니면 404)

## 제주 전통주 `/sool` (2026-12-01 추가, my-jeju)

누구나 볼 수 있습니다. 자료는 `api/data/sool.json`(공개 자료로 확인한 값만, 모르는 값은 `null`).

| 주소 | 응답 |
|---|---|
| `GET /sool` | `{ notice{learning, adult, health}, definition[{title, body}], definition_source{label, url}, kinds[{name, body}], stories[{title, body}] }` |
| `GET /sool/events` | `[{ id, name, period, end_date, place, summary, source{label, url}, status }]` — `status`: `upcoming` · `ended` · `unknown`, 오늘(한국 시간) 기준으로 서버가 계산 |
| `GET /sool/shops` · `GET /sool/breweries` | `[{ id, name, address, phone, tags[], summary, caution, source{label, url} }]` — `address`·`phone`·`caution`·`source.url` 은 `null` 일 수 있음 |
| `GET /sool/finder` | `{ questions[{ key, question, low, high }] }` — `key`: `sweet` · `sour` · `aroma` · `body` |
| `POST /sool/finder` | 본문 `{ sweet, sour, aroma, body }`(각 0~5, 범위 밖이면 422) → `[{ id, name, taste, description, jeju_story, pairing, match }]` 일치율(`match`, 0~100) 높은 순 |

## 제주 술 이야기 노트 `/note` (2026-12-01 추가, my-jeju)

기획안 「제주 술 이야기 노트」의 다섯 메뉴. 자료는 `api/data/note.json`. 도수·원료·산지·맛 수치·판매처·방문 정보는 기업 확인 전까지 `null`.

### 언어 `?lang=ko|en|zh` (2026-12-08 추가)

`/note` 아래 모든 주소(GET · POST)는 쿼리 `lang` 을 받습니다. 없거나 모르는 값이면 `ko`(지금과 똑같음 — 앱은 고칠 것 없음).

- **응답 모양은 그대로**, 글 칸만 그 언어로 바뀝니다. 번역은 미리 만들어 둔 `api/data/i18n/en.json` · `zh.json`(한국어 글 → 번역 글)에서 찾고, **없는 글은 한국어 그대로** 나갑니다. 요청마다 AI 로 번역하지 않습니다.
- **바뀌지 않는 칸**(화면이 그 값을 다시 서버로 보내거나 값으로 비교하는 것, 고유명사): `id`, `drinks`, `examples`, `items`, `listed_name`, `maker`, `drink`, `series`, `aroma`, `aroma_types`, `abv_fit`, `address`, `phone`, 주소(url) · 사진 · 출처 칸. 목록은 `services/i18n.py` 의 `KEEP_KEYS`. `name` 칸은 번역표를 따릅니다: 분류 이름은 번역, 양조장 · 가게 · 명소 이름은 `원어 (설명)`(예: `성산일출봉 (Seongsan Ilchulbong)`), 술 이름은 원어 그대로(판매처 찾기 · 챗봇이 다시 받으므로 바뀌면 안 됨). 이 중 화면에 보이는 고정 값(`series` · `aroma` · `abv_fit`)은 웹 사전이 번역합니다.
- 관리자가 고친 칸(`note_edits`)은 언어와 상관없이 덮어쓴 값이 그대로 보입니다(번역 파일에 없는 새 글이므로 한국어).
- `POST /note/guide?lang=en` — AI 답(`reply` · `suggestions`)을 그 언어로 씁니다. 키가 없어 규칙 방식으로 답할 때는 답 글이 한국어입니다.
- 새 자료를 넣으면 `python -m tools.i18n_strings` 로 번역이 빠진 글을 찾아 `data/i18n/*.json` 에 더합니다(`pytest` 가 빠진 번역을 잡음).

| 주소 | 응답 |
|---|---|
| `GET /note` | `{ notice{learning, health, source, brand_use, adult}, hero{title, poem[], poem_note}, sool_kinds[{id, name, label, story, examples[]}] }` — `sool_kinds` 는 첫 화면 '제주 술의 세 갈래'(탁주 · 약주 · 증류주, 예전 꽃 달력 자리). `examples` 는 도감에 있는 술 이름만 |
| `GET /note/festivals` | (2026-12-08 추가 · 같은 날 바뀜) 홈 화면 '제주의 축제' 슬라이드 — **지금 열리거나 날짜가 발표된 다가오는 축제만**: `{ note, source, festivals[{id, name, start_date, end_date, status("now"\|"upcoming"), period, place, summary, url, photo{src, alt, credit, source_url}}] }`. 서버가 한국 시간 오늘로 `end_date` 가 지난 축제를 빼고 `start_date` 순으로 보냄(모두 끝나면 빈 목록). 자료는 `api/data/festivals.json`(비짓제주 축제 안내 · 공식 누리집에서 확인해 적음). `url` 은 공식 안내, 사진은 위키미디어 공용의 공개 라이선스 사진, `credit`(저작자 · 라이선스)을 화면에 표시. `?lang=en\|zh` 면 글만 번역(`url` · 날짜 · `status` · 사진 칸은 그대로) |
| `GET /note/products` | `[{ id, series("꽃술"·"푸드페어링"), name, tags{flower, season, situation[], story}, poem, headline }]` 7종 |
| `GET /note/products/{id}` | 위 + `story, kind, abv, ingredients, origin, volume, taste{sweet, sour, aroma, body, finish}, notes{first, palate, finish}, pairing, serving{temperature, glass, storage}, checked_at` (확인 전 `null`). 없으면 404 |
| `GET /note/taste` | 와인처럼 고르는 취향 찾기: `{ rule[], axes[{key, label, low, high}], abv_levels[{level, label, target}], aroma_types[], categories[{id, name, like, profile{sweet, sour, body, intensity} \| null, aroma, drinks[{no, id, name, abv}]}], note, filters[] }` — 취향 분류 8가지 · 술 33종. `abv` 미확인은 `null`, 기타 분류는 `profile: null` |
| `POST /note/taste` | 본문 `{ sweet, sour, body, intensity (각 0~5), abv (1~5 단계), aroma ("상관없음"·"과일·꽃"·"곡물·누룩"·"허브·약초·커피"·"깔끔") }` → `{ category{id, name, like, profile, aroma}, category_match, ranking[{id, name, match}], drinks[{no, id, name, abv, category_id, category_name, category_rank, match, abv_fit}] (6개), rule[], note }`. 규칙: ① 맛 구조가 가장 가까운 분류(향의 결이 다르면 뒤로) → ② 술마다 '분류의 맛 구조 일치 − 원하는 도수와의 거리'로 점수를 매겨 높은 순 → ③ 비슷한 술만 나오지 않게 한 분류에서 2가지까지, 같은 이름은 한 번만(첫 두 자리는 가장 맞는 분류에서 도수가 가까운 술). 그래서 6가지는 늘 3개 이상의 분류에서 나옵니다. `match` 는 분류의 맛 구조 일치율, `abv_fit` 은 "도수 딱 맞음"·"도수 가까움"·"도수 차이 있음"·"도수 미확인". 범위 밖은 422 |
| `GET /note/shops` | `{ official[], official_status, online_notice, regions[], types[], gift{title, body, items, price}, reference_note, reference[{id, name, region, type, address, phone, hours, items, checked_at, source}] }` — `official` 은 기업 확인 전까지 빈 목록 |
| `GET /note/brewery` | `{ name_story[{word, meaning}], about, timeline[{era, title, body}], video{url \| null, title, note}, process[{step, body}], process_note }` — 한 기업이 아니라 제주 증류주 역사 · 제주 양조장 전체의 이야기(`name_story` 는 제주 술 낱말 오메기 · 고소리). 간략하게(2026-12-04): 기업 정보 · 방문 정보 · 체험(기획 제안) · 안내 문구는 뺌. `video.url` 이 `null` 이면 화면은 빈 영상 칸('준비 중')을 보여 줍니다. `.mp4` 로 끝나면 웹의 영상 파일(`web/public/videos/…`)을 바로 재생하고, 그 밖의 주소는 임베드(iframe)로 보여 줍니다 |
| `GET /note/trip` | `{ questions[], notice, source }` |
| `POST /note/trip` | 본문 `{ style, companion, season }` → `{ best: Course, others: Course[], tip, notice }` |
| `GET /note/courses/{id}?season=` | `Course` — 저장·공유한 코스 다시 열기. 없으면 404 |

`Course` = `{ id, title, ip, poem, jeju_word{word, meaning}, products, duration, stops[{ name, note, spot: Spot | null }] }`. 정류장은 **DB 에 있는 관광지만** `spot` 으로 이어 붙이고, 없는 곳(양조장 등)은 이름만 둡니다.

### 어디서 사나요 — 취향 술을 내 위치 근처에서 살 수 있는 곳 (2026-12-03 바뀜)

'내 위치로 찾기'(가까운 양조장) 메뉴를 없애고, **술 사기(판매처)** 와 **양조장 체험(양조장 여행)** 을 나눴습니다. 이 주소는 술 사기만 맡습니다. 웹은 '취향으로 찾기' 결과 아래에서 부릅니다.

| 주소 | 응답 |
|---|---|
| `GET /note/shops/nearby` | `{ start_points[{id, label, lat, lng}], kind_labels{brewery, sool, bottle}, notice, source_note, privacy, total, picks[{id, name, area, kind}] }` — GPS 를 못 쓸 때 고를 출발점. `total` · `picks` 는 추천 후보(전통주 가게 · 양조장 직판) |
| `POST /note/shops/nearby` | 본문 `{ lat, lng, limit(1~10, 기본 3), label?, drinks?(취향 결과 술 이름, 최대 6개) }` → `{ origin{lat, lng, label}, outside_jeju, sellers[Seller + {distance_km, travel_min, matched[], reasons[]}], total, kind_labels, notice, source_note }` |

`Seller` = `{ id, name, kind("brewery" 양조장 직판 · "sool" 전통주 가게 · "bottle" 바틀샵 · 와인샵), area, address, phone, lat, lng, jeju_sool, note, drinks[], kakao_url, source{label, url} }`

- 판매처 30곳: 마트 · 술집 · 도매를 빼고 카카오맵 '주류판매' 장소 가운데 후기 · 블로그 · 태그로 술을 파는 것이 확인된 26곳(`shops.sellers.places`) + 직접 살 수 있다고 확인된 양조장 4곳(`shops.sellers.brewery_shops` → `shops.nearby.places` 의 id). `jeju_sool` 은 제주 전통주가 있다고 확인된 곳만 `true`.
- **추천 후보 (2026-12-03 좁힘)**: `kind` 가 전통주 가게(`sool`) · 양조장 직판(`brewery`)이고 `jeju_sool: true` 인 곳만 추천합니다. 바틀샵 · 와인샵 · 수제맥주 가게는 제주 술이 있는지 확실하지 않아 자료로만 두고 추천하지 않습니다.
- 줄 세우기: 차로 걸리는 시간(직선 × 1.3 ÷ 시속 40km, 5분 단위 올림 — 양조장 여행과 같은 셈)이 짧은 순. 취향 술(`drinks`)을 빚는 양조장 직판은 −20분으로 셉니다(`matched` 에 그 술 이름). 이유(`reasons`)는 한 줄.
- 위치는 **본문으로** 받고 저장하지 않습니다. 화면은 약 100m 단위로 줄여 보냅니다. 제주 중심에서 80km 넘게 떨어지면 `outside_jeju: true`.
- 지도는 화면이 카카오 지도 SDK 로 그립니다(키는 `web/.env.local` 의 `NEXT_PUBLIC_KAKAO_MAP_KEY`). 카카오가 막히면 구글 지도 길찾기로 대신 보여 줍니다. 로드뷰는 쓰지 않습니다.

### 술길 안내 챗봇 — 양조장 · 구매처 · 체험 묻고 답하기 (2026-12-03 새로)

모든 화면 오른쪽 아래 버튼으로 여는 대화창이 부릅니다. "이 술 지금 서귀포 근처에서 살 수 있는 곳 있어?" 같은 물음에 **노트 자료(양조장 10곳 · 판매처 · 취향 술 목록)에 있는 것만으로** 답합니다.

**AI 답 (2026-12-03 바뀜)**: 서버에 `GEMINI_API_KEY` 가 있으면 Gemini 가 질문을 읽고 답합니다(`mode: "ai"`). 키가 없거나 AI 가 실패하면 아래 규칙 방식으로 답합니다(`mode: "rule"`).
- AI 에게는 질문 · 앞 대화(최대 6개) · 노트 자료(술 이름과 만드는 곳, 양조장, 추천 판매처 7곳, 동네 이름)만 줍니다. 위치 좌표는 주지 않고, 위치를 알면 장소별 "차로 약 N분"만 적어 줍니다.
- 모델은 `GEMINI_GUIDE_MODEL`(기본 `gemini-3.5-flash-lite`, 일정 짜기의 `GEMINI_MODEL` 과 따로). 무료 키에서 `gemini-3.8-flash` 는 분당 5번 한도에 자주 붐벼(503) 가벼운 모델을 씁니다. 503 이면 1초 뒤 한 번만 다시 묻고, 그래도 안 되면 규칙 방식.
- 출발점은 사용자가 쓴 동네(이번 질문 → 앞 질문 최근 것부터) → GPS 순. AI 가 고른 동네는 쓰지 않습니다(양조장이 있는 동네를 출발점으로 착각할 수 있어서).
- GPS 가 제주 밖(중심에서 80km 넘게)이면 양조장 여행과 같이 제주국제공항에서 잽니다. 이때 `origin.label` 은 `제주국제공항`, `notice` 앞에 "제주 밖이라 공항에서 출발" 안내가 붙습니다. AI 에게는 좌표 대신 "위치를 알고 있음" / "공항에서 출발" 이라고만 알려 줍니다.
- AI 는 JSON `{ reply, drink, intent, brewery_ids[], seller_ids[], spot_ids[], suggestions[] }` 로 답합니다. 관광지는 노트의 관광지 30곳(`brewery_trip.spots`, 양조장 여행과 같은 자료)에서만 고릅니다. 서버가 검사합니다: 자료에 없는 id · 술 이름은 버리고, 카드(양조장 · 판매처)는 서버 자료로 다시 만듭니다.
- 구매를 물었는데 AI 가 판매처를 고르지 않았고 위치를 알면, '어디서 사나요'와 같은 셈으로 가까운 세 곳을 채웁니다.

| 주소 | 응답 |
|---|---|
| `GET /note/guide` | `{ greeting, examples[], notice, privacy }` — 첫 인사와 예시 질문 |
| `POST /note/guide` | 본문 `{ message(1~200자), drink?(지금 보던 술 이름), lat?, lng?, label?, history?[{role:"user"\|"bot", text(1~400자)}](최대 6개) }` → `GuideReply` |

`GuideReply` = `{ mode("ai" · "rule"), reply, drink, maker, intent("buy" 구매 · "visit" 체험 · "where" 위치 · "spots" 근처 관광지 · null), origin{lat, lng, label} \| null, breweries[GuideBrewery], sellers[Seller + {distance_km, travel_min, matched[], reasons[]}], spots[GuideSpot], suggestions[], notice }`

`GuideSpot` = `{ id, name, area, intro, lat, lng, from_name, travel_min }` — `from_name` 에서 차로 약 `travel_min` 분 (기준 장소가 없으면 둘 다 null)

**근처 관광지 (2026-12-03 더함)**: "오메기술 파는 곳 근처 관광지" 처럼 물으면, 그 술을 살 수 있는 곳(직접 파는 양조장 → 빚는 양조장 → 가까운 판매처)이나 말한 동네를 기준으로 가까운 관광지 세 곳을 답합니다. 관광지 낱말("관광지 · 명소 · 볼거리 · 가볼 · 구경 · 여행지 · 놀 곳")이 있으면 구매 · 체험보다 먼저 봅니다.

`GuideBrewery` = `{ id, name, area, address, phone, lat, lng, visiting, activities[라벨], closed_days[], can_buy, travel_min?, distance_km?, booking, source{label, url} }`

아래는 규칙 방식(키가 없을 때)의 셈입니다.

- 술 이름: 질문 글에서 노트에 있는 술 이름(띄어쓰기 무시, 긴 이름 먼저)을 찾고, 없으면 `drink`(보던 술)를 씁니다.
- 위치: 질문 글의 동네 이름(서귀포 · 중문 · 성산 · 애월 · 한림 · 함덕 · 표선 · 구좌 · 공항 · 제주시 · 동문시장 등, `guide.areas`)이 먼저, 없으면 `lat · lng`(약 100m 로 줄여 보냄, 저장 안 함).
- 하려는 일: "사/구매/파는" → 구매, "체험/시음/투어/견학/예약/클래스" → 체험, "어디/위치/양조장" → 위치. 없으면 위치를 알면 구매, 술만 알면 위치로 봅니다.
- 구매는 '어디서 사나요'와 같은 셈(전통주 가게 · 양조장 직판, 가까운 세 곳)을 씁니다. 가게에 그 술이 있는지는 자료에 없어 "전화로 확인"이라고 답합니다.
- 체험 · 시음 예약 정보는 자료에 없어, 있는 체험 종류만 알려 주고 예약은 전화 확인으로 안내합니다(`booking`).
- 질문 글은 저장하지 않습니다. AI 방식에서는 답을 만들려고 질문 글을 Google Gemini 로 보냅니다(`privacy` 문구에 적음).

## 양조장 여행 — 내 위치에서 가기 좋은 양조장 한 곳 (`/note/brewery-trip`)

`/note/trip`(여행 스타일 · 동행 · 계절 → 미리 만든 5코스)은 앱이 아직 쓰고 있어 그대로 둡니다. 웹의 ⑤ 양조장 여행은 아래 주소를 씁니다.
손님은 보통 양조장을 한 곳만 들르므로, 여러 곳을 잇는 시간표 대신 추천 한 곳과 다른 후보 두 곳을 돌려줍니다.

| 주소 | 설명 |
|---|---|
| `GET /note/brewery-trip` | `{ questions[{key, question, hint?, options[{value, label}]}], start_points[{id,label,lat,lng}], activity_labels, drink_type_labels, notice, total }` — 문항은 세 가지: `where`(gps 현재 내 위치 사용 / jeju-city 제주시 · 공항 / east 성산 · 표선 / west 애월 · 한림 / south 서귀포 · 중문 — 관광객이 아는 동네 이름으로, 안쪽 구분은 양조장 area 앞머리 제주시 · 동부 · 서부 · 남부) · `purpose`(class/tour/any — 술 사 오기는 '내 위치로 찾기'와 겹쳐 뺌) · `drink`(takju/yakju/spirit/fruit/any). `start_points` 는 GPS 를 못 쓸 때 고를 출발점 |
| `POST /note/brewery-trip` | 본문 `{ where, lat?, lng?, start?, purpose, drink }` — `where=gps` 면 내 위치(lat, lng, 약 100m 단위로 줄여 보냄 · 저장 안 함)나 출발점 id 중 하나가 필요(제주 밖 위치면 제주국제공항에서 출발). 지역(`jeju-city` 등)이면 위치를 보내지 않음 → `{ title, mode("gps" | "region"), start{id("gps" · 출발점 id · 지역 값),label,lat,lng}, pick{place{…양조장, activities[], closed_days[], visit_source?, drink_types[]}, travel_km(지역이면 null), travel_min(지역이면 null), stay_min, reasons[]}, others[pick 과 같은 모양, 최대 2곳], spots[{id, name, area, intro, lat, lng, photo{url, credit, license, source_url}, travel_km, travel_min}], spot_note, notices[], activity_labels, drink_type_labels, unknown_visit }`. `where=gps` 인데 위치 · 출발점이 둘 다 없으면 422, 모르는 출발점 404 |

- `spots` 는 추천 양조장에서 가까운 명소 3곳(가까운 순)입니다. 명소 30곳은 `brewery_trip.spots` 에 있습니다 — 제주특별자치도 '관내 관광지 이미지데이터'(공공데이터포털, 제주시만 있음)의 관광지 목록과 서귀포 대표 명소에서 골랐고, 위치는 카카오 지도 장소 검색, 사진은 위키미디어 공용 CC · 퍼블릭 도메인 사진(`web/public/spots/*.jpg`)입니다. 이 데이터의 사진 주소(api.brandcontents.or.kr)는 도메인이 사라져 쓰지 못했습니다.
- 양조장 칸에는 사진을 넣지 않습니다(가게 자체의 자유 이용 사진이 없음). 사진은 "들른 뒤 가볼 만한 곳"의 명소에만, 찍은 사람 · 라이선스 · 출처 링크와 함께 보여 줍니다.
- 양조장은 `shops.nearby.places`(운영 확인된 10곳) 한 목록만 씁니다. 체험 · 휴무 같은 방문 정보는 출처가 있는 곳만 적고(`visit_source`), 모르면 비워 둬 화면이 "전화 확인"으로 안내합니다.
- 규칙: 내 위치면 출발지(내 위치 → 출발점 → 제주 밖이면 공항)에서 전체 양조장을, 지역이면 그 지역(양조장 `area` 앞머리: 제주시 · 동부 · 서부 · 남부) 양조장만 → 맞는 정도(하고 싶은 것 +3 · 궁금한 술 +2)가 큰 곳, 같으면 가까운 곳(지역이면 지역 가운데에서)이 추천, 그다음 두 곳이 후보. 지역을 고르면 손님 위치를 모르므로 거리 · 시간을 주지 않고(null), 화면도 보여 주지 않습니다(길찾기는 도착지만). 이동 시간은 직선거리 × 1.3 ÷ 시속 40km(5분 단위 올림), 머무는 시간은 60분(클래스 120분).
- `nearby` 응답의 양조장에도 `activities`, `closed_days`, `visit_source` 가 더해졌습니다.


## 관리자 `/admin` (2026-12-07 상태판 추가, my-jeju)

- 모든 `/admin` 주소는 서버가 막습니다: 로그인 안 함 → **401**, 로그인했지만 관리자가 아님 → **403**.
- 관리자 = 서버 환경변수 `ADMIN_EMAILS`(쉼표로 구분)에 적힌 이메일로 구글 로그인한 사람. 화면이 보낸 값은 믿지 않습니다.
- 화면은 `Authorization: Bearer <Supabase 로그인 토큰>` 을 보냅니다.

### GET /admin/places

```json
{
  "counts": [{ "label": "양조장", "value": 10 }, { "label": "판매처", "value": 26 }, { "label": "명소", "value": 30 }],
  "items": [
    { "section": "양조장", "id": "jeju-saemju", "name": "제주샘주", "area": "제주시 · 애월", "address": "…", "phone": "064-…",
      "lat": 33.44, "lng": 126.33, "description": "대표 술: …", "photo_url": null, "photo_credit": null, "problems": [], "edited": [] }
  ]
}
```

- 사이트(양조장 이야기 · 판매처 찾기 · 양조장 여행)에 실제로 보이는 장소를 그대로 펼칩니다. 고치려면 `api/data/note.json` 을 고쳐 다시 배포합니다.
- `problems` 는 `/admin/overview` 의 `issues` 와 같은 규칙으로 찾은 문장입니다.

### 노트 자료 고치기 `/admin/note-edits`

사이트의 장소 자료는 `api/data/note.json` 에 있고 운영 서버는 이 파일을 바꿀 수 없습니다. 그래서 고친 칸만 DB `note_edits` 표에 적고, 서버가 읽을 때 파일 자료 위에 덮어씁니다(사이트 전체에 바로 반영, 다른 서버는 최대 60초 뒤).

- 고칠 수 있는 칸: 양조장 `phone · phone_checked · address · area · lat · lng` / 판매처 `phone · phone_checked · address · area · note · lat · lng` / 명소 `area · intro · lat · lng`
- `phone_checked`(전화번호 확인): 카카오맵에 같은 가게는 있는데 번호가 없을 때 AI 도우미가 `"카카오맵에도 없음"` 으로 제안합니다. 적용하면 손볼 곳의 '전화번호 없음'에서 빠집니다(사이트 응답에는 나오지 않음). AI 가 스스로 제안한 `phone_checked` 는 서버가 버립니다.
- 값 검사: 전화번호는 0으로 시작하는 9~12자리(→ `064-799-1234` 모양으로), 좌표는 제주 범위, 글자는 길이 제한. 틀리면 422, 없는 곳이면 404.

```
POST /admin/note-edits   { "section": "판매처", "id": "pickpick", "field": "phone", "value": "0647601234" }
→ { "section": "판매처", "id": "pickpick", "name": "픽픽", "field": "phone", "field_label": "전화번호",
    "original": null, "value": "064-760-1234", "updated_at": null }
GET    /admin/note-edits                                   → 위 모양의 목록(최근 것부터)
DELETE /admin/note-edits?section=판매처&id=pickpick&field=phone   → 204, note.json 원래 값으로
```

### POST /admin/assistant

```json
요청: { "message": "픽픽 전화번호 064-760-1234 추가해 줘", "history": [{ "role": "user", "text": "…" }] }
응답: {
  "mode": "ai",
  "reply": "아래 '적용'을 누르면 바뀌어요.",
  "edits": [{ "section": "판매처", "id": "pickpick", "name": "픽픽", "field": "phone", "field_label": "전화번호",
              "current": null, "value": "064-760-1234", "source": null }],
  "notices": [],
  "suggestions": ["다른 곳도 볼까요?"]
}
```

- AI 는 **제안만** 합니다. 관리자가 화면에서 '적용'을 누르면 `POST /admin/note-edits` 로 저장합니다.
- 전화번호를 "찾아 줘"라고 하면 AI 가 `lookups` 로 곳을 고르고, 서버가 **카카오 로컬(장소 검색)** 에서 공개 번호를 찾아 제안합니다. 제안에는 `source: {"label": "카카오맵 · 픽픽", "url": "http://place.map.kakao.com/…"}` 가 붙습니다. 같은 곳인지는 카카오 장소 번호(kakao_url) 또는 비슷한 이름 + 300m 안으로 확인합니다. 서버에 `KAKAO_REST_API_KEY` 가 없거나 값에 한글 · 따옴표 등이 섞였으면 `notices` 로 알립니다(서버가 멈추지 않음).
- 전화번호 · 주소 · 좌표는 관리자가 대화에 적은 값만 받습니다. AI 가 지어낸 값 · 자료에 없는 곳은 서버가 빼고 `notices` 에 까닭을 적습니다.
- AI 에게는 장소 자료와 손볼 점만 보냅니다(사용자 이메일 등은 보내지 않음). 서버에 키가 없거나 AI 가 실패하면 `mode: "rule"` 로 안내만 합니다.

### GET /admin/overview

```json
{
  "system": { "database": "error", "spots": null, "ai": "ai", "login": "on", "photos": 55 },
  "admins": 1,
  "counts": [ { "label": "제주 술", "value": 29 }, { "label": "양조장", "value": 10 } ],
  "issues": [ { "section": "판매처", "item_id": "pickpick", "name": "픽픽", "problem": "전화번호 없음" } ]
}
```

- `system` 은 `GET /status` 와 같은 모양. `admins` 는 등록된 관리자 **수**만(이메일은 내보내지 않음).
- `issues` 점검 규칙: 술(사진 · 사진 출처 · 도수 없음), 양조장 · 판매처(전화번호 · 좌표 없음, 좌표가 제주 밖), 명소(사진 · 출처 · 라이선스 없음, 좌표가 제주 밖). 규칙은 `api/services/admin_overview.py` 의 `CHECKS` 에 함수를 더해 늘립니다.
