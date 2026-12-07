-- 001_init.sql — 제주 한 바퀴 기본 테이블
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)

-- 1) 관광지 ---------------------------------------------------------------
create table if not exists public.spots (
  id          bigint generated always as identity primary key,
  source      text not null default 'sample',        -- 어디서 온 데이터인가 (sample / tourapi)
  source_id   text not null,                          -- 원본의 고유 번호
  title       text not null,
  category    text not null,                          -- 관광지 · 문화시설 · 축제 · 레포츠 · 쇼핑 · 음식점
  area        text not null,                          -- 제주시 · 서귀포시 · 동부 · 서부
  address     text not null default '',
  lat         double precision,
  lng         double precision,
  image_url   text,
  overview    text not null default '',               -- 원본 소개 글
  one_liner   text not null default '',               -- 우리가 붙인 한 줄 소개
  theme_tags  text[] not null default '{}',           -- 우리가 붙인 테마 태그
  indoor      boolean not null default false,         -- 우리가 붙인 실내/실외
  updated_at  timestamptz not null default now(),
  unique (source, source_id)                          -- 같은 원본을 다시 받아도 한 줄만 유지
);

create index if not exists spots_theme_tags_idx on public.spots using gin (theme_tags);
create index if not exists spots_area_idx on public.spots (area);

-- 2) 찜 -------------------------------------------------------------------
create table if not exists public.favorites (
  user_id     uuid   not null references auth.users (id) on delete cascade,
  spot_id     bigint not null references public.spots (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, spot_id)                      -- 같은 곳을 두 번 찜할 수 없음
);

-- 3) 저장한 일정 ------------------------------------------------------------
create table if not exists public.trips (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  itinerary   jsonb not null,
  created_at  timestamptz not null default now()
);

create index if not exists trips_user_idx on public.trips (user_id, created_at desc);

-- 4) 보안 ------------------------------------------------------------------
-- 행 단위 보안(RLS)을 켜고 정책을 하나도 만들지 않습니다.
-- => 웹·앱이 가진 공개 키(anon)로는 이 테이블을 읽을 수도 쓸 수도 없습니다.
-- => 비밀 키(service_role)를 가진 우리 서버(FastAPI)만 접근합니다.
alter table public.spots     enable row level security;
alter table public.favorites enable row level security;
alter table public.trips     enable row level security;

revoke all on public.spots, public.favorites, public.trips from anon, authenticated;
grant  all on public.spots, public.favorites, public.trips to service_role;
-- 002_image_credit.sql — 사진 출처 칸 추가
-- Supabase 대시보드 > SQL Editor 에서 001 다음에 실행합니다. (여러 번 실행해도 안전)
--
-- 공개 라이선스(CC BY 등) 사진은 "누가 찍었고 어떤 라이선스인지"를 함께 보여 줘야 쓸 수 있습니다.
-- 그래서 사진 주소 옆에 출처를 같이 저장합니다.

alter table public.spots add column if not exists image_credit     text;  -- 예: "홍길동 · CC BY-SA 4.0"
alter table public.spots add column if not exists image_source_url text;  -- 사진 원본 설명 쪽 주소
-- 003_admin.sql — 관리자 화면과 커서 페이징에 필요한 것
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)
-- 001_init.sql, 002_image_credit.sql 을 먼저 실행한 뒤에 실행합니다.

-- 1) 여행지 숨김 ------------------------------------------------------------
-- 관리자가 지우는 대신 숨깁니다. 숨긴 곳은 목록·상세·일정 추천에 나오지 않습니다.
-- (지우면 그곳을 찜한 기록과 저장한 일정이 어긋나므로, 되돌릴 수 있는 숨김을 씁니다)
alter table public.spots add column if not exists hidden boolean not null default false;

-- 2) 찜에 번호 붙이기 --------------------------------------------------------
-- 커서 페이징은 "마지막으로 받은 줄의 번호보다 작은 것부터"로 다음 묶음을 찾습니다.
-- 찜에는 번호가 없었으므로 하나 붙입니다. 번호가 클수록 나중에 찜한 것입니다.
alter table public.favorites add column if not exists id bigint generated always as identity;
create unique index if not exists favorites_id_idx on public.favorites (id);

-- "이 사람의 찜을 번호 큰 순으로" / "이 사람의 일정을 번호 큰 순으로"를 빨리 찾게 합니다.
create index if not exists favorites_user_id_idx on public.favorites (user_id, id desc);
create index if not exists trips_user_id_idx     on public.trips     (user_id, id desc);

-- 3) 사용자 목록 -------------------------------------------------------------
-- 로그인 정보(auth.users)는 Supabase 가 관리하는 곳이라 우리 서버가 목록으로 넘겨 보기 어렵습니다.
-- 그래서 가입할 때마다 한 줄씩 따라 적는 표를 둡니다. 이용 정지 여부도 여기에 적습니다.
create table if not exists public.profiles (
  no          bigint generated always as identity primary key,   -- 가입 순서 번호(커서로 씀)
  id          uuid not null unique references auth.users (id) on delete cascade,
  email       text,
  suspended   boolean not null default false,                    -- true 면 찜·일정 저장을 못 함
  created_at  timestamptz not null default now()
);

-- 새로 가입하면 profiles 에 한 줄을 자동으로 넣습니다.
-- security definer: 가입 처리를 하는 쪽(auth)이 public.profiles 에 쓸 수 있게 함수 주인의 권한으로 실행합니다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 이 파일을 실행하기 전에 이미 가입한 사람도 넣어 줍니다.
insert into public.profiles (id, email)
select u.id, u.email from auth.users u
on conflict (id) do nothing;

-- 4) 관리자 화면용 보기(view) -------------------------------------------------
-- 사용자마다 찜 수·일정 수를 따로 물으면 20명에 40번을 묻게 됩니다. 한 번에 세어 주는 보기를 둡니다.
-- security_invoker: 보기를 부른 쪽의 권한으로 아래 표들을 읽습니다(공개 키로는 읽히지 않게).
create or replace view public.admin_users
with (security_invoker = true) as
select
  p.no,
  p.id,
  p.email,
  p.suspended,
  p.created_at,
  (select count(*) from public.favorites f where f.user_id = p.id) as favorite_count,
  (select count(*) from public.trips     t where t.user_id = p.id) as trip_count
from public.profiles p;

-- 5) 보안 ------------------------------------------------------------------
-- 001 과 같은 원칙: 공개 키(anon)로는 읽을 수도 쓸 수도 없고, 우리 서버(service_role)만 접근합니다.
-- 보기(view)는 표와 따로 권한을 가지므로 빠뜨리지 않고 막습니다.
alter table public.profiles enable row level security;

revoke all on public.profiles, public.admin_users from anon, authenticated;
grant  all on public.profiles to service_role;
grant  select on public.admin_users to service_role;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 표 모양이 바뀐 것을 API 쪽에 알립니다. (Supabase 는 스스로 알아채지만, 로컬 Docker 에서는 필요합니다)
notify pgrst, 'reload schema';
-- 004_ai_usage.sql — AI 사용량 기록
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)
-- 001 ~ 003 을 먼저 실행한 뒤에 실행합니다.

-- AI 일정 짜기(POST /agent/plan)가 한 번 불릴 때마다 서버가 한 줄씩 적습니다.
-- 요청 글 · 일정 내용 · AI 키는 적지 않습니다. "누가 · 언제 · 어떤 방식으로 · 얼마나"만 적습니다.
create table if not exists public.ai_usage (
  id            bigint generated always as identity primary key,
  user_id       uuid references auth.users (id) on delete set null,   -- 로그인하지 않은 요청은 비어 있음
  mode          text not null check (mode in ('ai', 'rule')),          -- ai: AI 가 짬 / rule: 규칙으로 짬
  key_source    text not null check (key_source in ('user', 'server', 'none')),  -- 내 키 / 서버 키 / AI 를 쓰지 않음
  days          int  not null,                                         -- 며칠 일정을 요청했는지
  duration_ms   int  not null default 0,                               -- 걸린 시간
  ai_calls      int  not null default 0,                               -- AI 를 부른 횟수(도구를 부르며 오간 왕복 수)
  tokens_in     int  not null default 0,                               -- AI 에게 보낸 토큰(모든 왕복의 합)
  tokens_out    int  not null default 0,                               -- AI 가 쓴 토큰(생각 포함)
  tokens_total  int  not null default 0,
  created_at    timestamptz not null default now()
);

-- "최근 며칠" / "이 사람의 최근 며칠"을 빨리 찾게 합니다.
create index if not exists ai_usage_created_idx on public.ai_usage (created_at desc);
create index if not exists ai_usage_user_idx    on public.ai_usage (user_id, created_at desc);

-- 화면은 이 표를 직접 읽지 못합니다. 서버(service_role)만 읽고 씁니다.
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant  all on public.ai_usage to service_role;

-- PostgREST(Supabase 의 API)가 새 표를 바로 알아보게 합니다.
notify pgrst, 'reload schema';
