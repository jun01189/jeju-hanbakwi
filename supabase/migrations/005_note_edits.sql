-- 005_note_edits.sql — 관리자가 고친 노트 자료(양조장 · 판매처 · 명소)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)
-- 001 ~ 004 를 먼저 실행한 뒤에 실행합니다.

-- 사이트의 장소 자료는 서버 파일(api/data/note.json)에 있고, 운영 서버는 그 파일을 바꿀 수 없습니다.
-- 그래서 관리자가 고친 칸만 이 표에 적고, 서버가 파일 자료 위에 덮어씁니다.
-- 한 곳의 한 칸에 한 줄입니다. 줄을 지우면(되돌리기) 파일의 원래 값이 다시 보입니다.
create table if not exists public.note_edits (
  id          bigint generated always as identity primary key,
  section     text not null check (section in ('양조장', '판매처', '명소')),
  item_id     text not null,                       -- note.json 의 id (예: pikpik)
  field       text not null,                       -- phone · address · lat · lng · area · note · intro
  value       jsonb not null,                      -- 새 값 (글자 또는 숫자)
  updated_by  uuid references auth.users (id) on delete set null,   -- 고친 관리자
  updated_at  timestamptz not null default now(),
  unique (section, item_id, field)
);

-- 화면은 이 표를 직접 읽지 못합니다. 서버(service_role)만 읽고 씁니다.
alter table public.note_edits enable row level security;
revoke all on public.note_edits from anon, authenticated;
grant  all on public.note_edits to service_role;

-- PostgREST(Supabase 의 API)가 새 표를 바로 알아보게 합니다.
notify pgrst, 'reload schema';
