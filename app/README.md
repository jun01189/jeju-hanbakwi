# 제주 술 이야기 노트 — 앱 (Flutter)

웹(`web/`)의 「제주 술 이야기 노트」를 휴대폰 앱으로 옮겼습니다. 제주의 꽃과 신화, 바다 이야기로 전통주를 알고 · 찾고 · 경험하는 학습용 앱입니다.
자료는 웹과 똑같이 서버(`api/`)의 `/note/*` 주소에서 받습니다(명세는 `docs/api.md`).

## 실행 방법

먼저 서버(`api/`)를 켜 둡니다(`http://localhost:8000`).

```bash
flutter pub get
cp env.example.json env.json        # Windows PowerShell 은 copy 를 쓰세요
flutter run --dart-define-from-file=env.json                 # 안드로이드 에뮬레이터
flutter run -d chrome --dart-define-from-file=env.json       # 크롬
```

## 설정 값 (`env.json`)

- `API_URL`: 서버(FastAPI) 주소. 안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`, 크롬에서는 `http://localhost:8000` (크롬이면 `10.0.2.2` 를 알아서 `localhost` 로 바꿉니다).
- `WEB_URL`: 웹 주소. 여행 코스 "공유 주소 복사"가 이 주소로 링크를 만듭니다(받는 사람은 앱 없이 웹에서 엽니다).

## 검사 명령

```bash
flutter analyze   # 정적 분석
flutter test      # 단위 · 위젯 테스트
```

## 화면 (웹 → 앱)

| 아래 탭 | 웹 주소 | 내용 |
|---|---|---|
| 홈 | `/` | 첫 화면 사진 · 시 구절 · 알기/찾기/경험하기 · 풍경 띠 · 사계절 꽃 달력 · 노트의 차례 |
| 취향 | `/taste` | 맛 구조 슬라이더 4개 + 도수 + 향의 결 → 나에게 맞는 제주 술 한 가지, 취향 분류 8가지, 제품 둘러보기 |
| 맛 프로필 | `/products`, `/products/{id}` | 꽃술 3종 · 푸드페어링 4종, 제품 상세 ①~⑧ 과 레이더 차트 |
| 판매처 | `/where` | 공식 판매처(준비 중) · 선물 꾸러미 · 참고 구매처(지역 · 유형 필터, 지도 앱으로 열기) |
| 양조장 | `/brewery`, `/trip` | 위쪽 탭 두 개: 양조장 이야기 / 양조장 여행(3문항 → 코스 추천 · 저장 · 공유) |

- 처음 켜면 "만 19세 이상입니까?"를 묻습니다. '아니오'면 취향 · 맛 프로필 · 판매처를 잠급니다. 답은 기기에 남고, 안내 띠의 "나이 확인 다시 하기"로 지웁니다.
- 모든 화면 아래에 학습용 표시 · 건강 경고 · 출처 안내 띠가 붙습니다. 서버가 꺼져 있어도 이 띠와 첫 화면은 보입니다.

## 폴더 안내 (`lib/`)

화면은 "그리기"만, 상태와 데이터 불러오기는 "컨트롤러"가 맡습니다. 컨트롤러는 위젯 없이 `test/controllers/` 에서 단위 테스트합니다.

| 폴더 · 파일 | 하는 일 |
|---|---|
| `main.dart`, `app.dart` | 앱 시작점과 기본 틀(테마, 첫 화면). `app_scope.dart` 는 화면 어디서든 api · 기기 저장소 · 탭 이동을 꺼내 쓰는 통로 |
| `screens/` | 화면. `home_shell.dart` 가 아래 탭과 성인 확인 창을 맡음. `brewery_tab.dart` 는 양조장 이야기 / 여행을 묶은 탭 |
| `controllers/` | 화면 상태: `load_controller`(값 하나 불러오기 — 웹의 useApi), `taste_controller`, `trip_controller`, `shops_controller` |
| `widgets/` | 여러 화면이 쓰는 조각: 상태 화면(불러오는 중 · 오류 · 없음), 제품 카드, 코스 카드, 레이더 차트, 술 사진, 지도 · 출처 링크, 안내 띠 |
| `models/` | 서버 응답 모양(`note_home`, `note_product`, `note_taste`, `note_place`, `note_trip`) |
| `api/api_client.dart` | 서버와 통하는 **유일한 문**. 화면과 컨트롤러는 http 를 직접 부르지 않음 |
| `storage/note_store.dart` | 기기에 남기는 것: 성인 확인 답, 저장한 코스(웹의 localStorage 와 같은 키 이름) |
| `format.dart`, `note_rules.dart` | 화면 없이 테스트하는 순수 함수(도수 글자, 필터, 레이더 좌표, 지도 · 공유 주소) — 웹의 `lib/note/pure.ts` 와 같은 규칙 |
| `config.dart`, `brand.dart`, `theme.dart` | 설정 값 읽기 / 서비스 이름 · 메뉴 문구 / 색 · 모서리(웹 `globals.css` 와 같은 값) |

## 이걸 바꾸려면 어디를 고치나

| 바꾸고 싶은 것 | 고칠 곳 |
|---|---|
| 서비스 이름, 만든 사람, 메뉴 이름 · 설명 | `lib/brand.dart` (웹은 `web/src/lib/brand.ts` — 둘을 같이 고치세요) |
| 색, 모서리 둥글기 | `lib/theme.dart` (`AppColors`, `AppRadius`). 바탕은 제주 바다 안개색 — 아이보리 · 크림 계열은 쓰지 않음 |
| 아래 탭(이름 · 아이콘 · 순서) | `lib/screens/home_shell.dart` 의 `_destinations` 와 `lib/app_scope.dart` 의 `NoteTab` |
| 첫 화면 사진 | `assets/hero/` (웹 `web/public/hero` 와 같은 파일) · 풍경 띠 사진은 `lib/widgets/home_photos.dart` |
| 술 사진 | `assets/drinks/` (서버가 `/drinks/PR….jpg` 로 알려 주면 이 폴더에서 꺼냄 — 웹 `web/public/drinks` 와 같은 파일) |
| 화면 내용(시, 꽃, 제품, 판매처, 코스) | 앱이 아니라 서버의 `api/data/note.json` |
| 새 서버 주소를 쓰기 | `docs/api.md` 먼저 → `lib/api/api_client.dart` 에 메서드 → `lib/models/` 에 모양 → `test/support.dart` 의 가짜 서버 |
