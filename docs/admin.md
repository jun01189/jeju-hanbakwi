# 관리자 모드 사용법 (한 장)

## 무엇을 하나요
- 주소: `https://<웹 주소>/admin` — 메뉴에는 없습니다. 주소를 알아도 **서버가 관리자인지 확인**하고, 아니면 401(로그인 필요) · 403(관리자 아님)으로 막습니다.
- **상태판**(지금 쓸 수 있음, DB 없이도 됨)
  - 서버 연결: DB · 로그인 · AI · 사진 수 · 등록된 관리자 수
  - 자료 수: 제주 술 · 양조장 · 판매처 · 근처 명소 · 여행 코스
  - 손봐야 할 곳: 사진 · 출처 · 도수 · 전화번호 · 좌표가 빠졌거나 좌표가 제주 밖인 항목. 검색 · 구역 거르기 · 더 보기
- **AI 도우미**(Gemini, 서버 키 사용): "손볼 곳 정리해 줘", "픽픽 전화번호를 064-760-1234 로 넣어 줘"처럼 묻습니다.
  - AI 는 **제안만** 합니다. 제안 카드의 **적용**을 눌러야 저장되고, 사이트(판매처 찾기 · 술길 안내 …)에 바로 보입니다.
  - 전화번호 · 주소 · 좌표는 관리자가 대화에 적은 값만 받습니다. AI 가 지어낸 값은 서버가 버리고 까닭을 보여 줍니다.
  - "전화번호 없는 곳 번호를 찾아 줘"라고 하면 서버가 **카카오맵(카카오 로컬 장소 검색)** 에 공개된 번호를 찾아 출처 링크와 함께 제안합니다. 링크를 열어 확인한 뒤 **적용**.
    - 서버 환경변수 `KAKAO_REST_API_KEY`(카카오 개발자 콘솔 > 내 애플리케이션 > 앱 키 > REST API 키)가 필요하고, 그 앱에서 '카카오맵' 사용 설정을 켜야 합니다.
  - 고칠 수 있는 칸: 양조장 전화번호 · 주소 · 지역 · 좌표 / 판매처 + 소개 / 명소 지역 · 소개 · 좌표. 이름 · 술 · 사진은 note.json 을 고쳐 배포.
  - 아래 **고친 기록**에서 원래 값 → 새 값을 보고 **되돌리기**로 원래대로.
  - 저장은 DB `note_edits` 표를 씁니다 → Supabase SQL Editor 에서 `supabase/migrations/005_note_edits.sql` 을 한 번 실행해야 합니다.
- **양조장 · 명소**(DB 없이도 됨): 사이트에 실제로 보이는 양조장 10 · 판매처 26 · 명소 30곳(`api/data/note.json`)을 그대로 보여 줍니다.
  - 이름 · 지역 · 주소 · 대표 술로 찾기, 구역 거르기, **손볼 곳만**(전화번호 · 좌표 · 사진 출처가 빠진 곳), 지도에서 보기.
  - 전화번호 · 주소 · 좌표 · 소개는 **AI 도우미**에서 고칩니다(고친 칸은 '관리자가 고침' 꼬리표). 그 밖의 칸은 `api/data/note.json` 을 고쳐 다시 배포합니다.
  - DB 관광지(spots 표)를 다루는 서버 주소 `/admin/spots` 는 그대로 있지만, 사이트가 DB 관광지를 쓰지 않아 화면에서는 뺐습니다. 그 화면은 커밋 3cdc54e 에 있습니다.
- **사용자 관리**(DB 필요): 이메일로 찾기, 가입일 · 찜 · 일정 수, 이용 정지(한 번 더 묻기) · 정지 풀기. 자기 자신은 서버가 정지를 막습니다.
- **AI 사용량**(DB 필요): 최근 7 · 30 · 90일, 요청 · 토큰 · 서버 키 토큰 · 오늘, 날짜별 막대, 많이 쓴 사용자.
- 어느 구역이든 로그인이 끝나면(401) 바로 '다시 로그인' 화면으로 돌아갑니다.

## 켜는 법 (처음 한 번)
1. Supabase → Authentication → Providers 에서 **Google** 을 켭니다.
2. Supabase → Authentication → URL Configuration 의 Redirect URLs 에 `https://<웹 주소>/admin` 과 `http://localhost:3000/admin` 을 더합니다.
3. 서버(Vercel api 프로젝트) 환경변수: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`(관리자 구글 이메일, 쉼표로 여러 명).
4. 웹(Vercel web 프로젝트) 환경변수: `NEXT_PUBLIC_SUPABASE_URL`(Supabase 프로젝트 주소 — 공개 값, 비밀 키 아님).
5. 다시 배포한 뒤 `/admin` → **구글로 로그인**.

> 비밀 키는 서버 환경변수에만 둡니다. 웹에는 공개 값인 프로젝트 주소만 넣습니다.

## 쓰는 법
1. `/admin` 을 열고 구글로 로그인합니다. (로그인은 이 탭에서만 기억합니다. 탭을 닫거나 1시간이 지나면 다시 로그인)
2. **상태판**에서 빨간 글씨(연결 안 됨 · 꺼짐)와 '손봐야 할 곳'을 봅니다.
3. 손볼 곳은 `api/data/note.json` 을 고쳐 다시 배포합니다. 다시 열고 **새로 고침**을 누르면 건수가 줄어듭니다.
4. 다 쓰면 **로그아웃**.

## 기능 더하기 (개발자용)
- 점검 규칙: `api/services/admin_overview.py` 의 `CHECKS` 에 함수 하나를 더합니다. (화면은 그대로)
- 새 구역: `web/src/lib/admin/sections.ts` 의 `ADMIN_SECTIONS` 에 한 줄 + `web/src/components/admin/AdminView.tsx` 의 `SECTION_VIEWS` 에 부품 하나(받는 값: `overview`, `token`, `onExpired`).
- 불러오기 · 저장은 `web/src/hooks/useAdminManage.ts`, 목록 · 더 보기는 `useAdminList.ts`, 장소 거르기는 `web/src/lib/admin/places.ts`, 서버 쪽 장소 목록은 `api/services/admin_overview.py` 의 `places()`.
- 새 서버 주소는 `api/routers/admin.py` 에 둡니다(파일 맨 위의 `get_admin_user` 가 모든 주소를 막음). `docs/api.md` 를 먼저 고칩니다.

## 되돌리기
관리자 모드를 넣기 직전 상태에 태그 `before-admin` 을 남겨 두었습니다.
- 관리자 커밋만 되돌리기(뒤에 한 다른 작업은 남김): `git revert --no-edit <관리자 커밋들>` — 커밋 이름은 `git log --oneline before-admin..` 으로 확인
- 그때 상태 그대로 보기: `git diff before-admin -- api web docs`
