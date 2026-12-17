-- 2026-12-17 한 번에 실행용: 아래 다섯 파일을 차례로 이어 붙인 것이에요.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run. (여러 번 실행해도 괜찮아요)
--   20261217000001_pixel_8bit.sql     픽셀 아트 3·8비트
--   20261217000002_museum.sql         학년 미술관
--   20261217000003_item_ideas.sql     아이템 아이디어함
--   20261217000004_class_visits.sql   다른 반 놀러가기
--   20261217000005_py_problems.sql    파이썬 문제방

-- ===== 20261217000001_pixel_8bit.sql =====
-- 2026-12-17 픽셀 아트 3비트(8색, RGB)·8비트(256색, RRRGGGBB) 허용
-- 8비트 그림은 칸마다 16진수 두 글자(00~ff)로 저장해요.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

alter table public.pixel_arts drop constraint if exists pixel_arts_bits_check;
alter table public.pixel_arts add constraint pixel_arts_bits_check check (bits in (1, 2, 3, 4, 8));

-- ===== 20261217000002_museum.sql =====
-- 2026-12-17 학년 미술관: 반 갤러리 그림 중 고른 것을 같은 학년 모두에게 보여 줘요. 하트는 한 사람이 한 번.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

alter table public.pixel_arts add column if not exists in_museum boolean not null default false;
alter table public.pixel_arts add column if not exists museum_at timestamptz;
create index if not exists pixel_arts_museum on public.pixel_arts (class_id, museum_at desc) where in_museum;

create table if not exists public.pixel_likes (
  art_id uuid not null references public.pixel_arts (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (art_id, student_id)
);
-- 서버(관리자 키)만 읽고 써요. 학생 브라우저에서 바로 읽을 수 없게 정책은 만들지 않아요.
alter table public.pixel_likes enable row level security;

-- ===== 20261217000003_item_ideas.sql =====
-- 2026-12-17 아이템 아이디어함: 학생이 갖고 싶은 아이템을 픽셀로 그려 선생님께 보내요.
-- 선생님이 채택하면 학생에게 코인을 주고, 그림은 나중에 상점 아이템으로 옮겨요.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

create table if not exists public.item_ideas (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  class_id uuid references public.classes (id) on delete set null,
  -- hat 모자 · face 얼굴 · neck 목 · fur 털 색 · room 반 미니룸 · etc 기타
  kind text not null check (kind in ('hat', 'face', 'neck', 'fur', 'room', 'etc')),
  name text not null check (char_length(name) between 1 and 20),
  note text,
  bits int not null check (bits in (1, 2, 3, 4, 8)),
  rows text[] not null,
  -- new 새로 옴 · later 고민 중 · adopted 채택 · declined 이번엔 안 돼요
  status text not null default 'new' check (status in ('new', 'later', 'adopted', 'declined')),
  reply text,
  coins_given boolean not null default false,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists item_ideas_school on public.item_ideas (school_id, created_at desc);
create index if not exists item_ideas_student on public.item_ideas (student_id, created_at desc);
alter table public.item_ideas enable row level security;

-- ===== 20261217000004_class_visits.sql =====
-- 2026-12-17 다른 반 놀러가기: 같은 학년 다른 반 미니룸을 구경하고, 정해진 응원(이모티콘)만 남겨요. 자유 글은 없어요.
-- 한 학생이 한 반에 하루 한 번 (다시 누르면 응원 종류만 바뀌어요).
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

create table if not exists public.class_cheers (
  id uuid primary key default gen_random_uuid(),
  from_student uuid not null references public.profiles (id) on delete cascade,
  from_class uuid references public.classes (id) on delete cascade,
  to_class uuid not null references public.classes (id) on delete cascade,
  emoji text not null check (emoji in ('clap', 'heart', 'star', 'bunny')),
  day date not null,
  created_at timestamptz not null default now(),
  unique (from_student, to_class, day)
);
create index if not exists class_cheers_to on public.class_cheers (to_class, day desc);
alter table public.class_cheers enable row level security;

-- ===== 20261217000005_py_problems.sql =====
-- 2026-12-17 파이썬 문제방: 문제마다 내가 낸 횟수와 처음 맞힌 때, 마지막에 낸 코드
-- 채점은 학생 브라우저에서 해요 (진짜 파이썬 Pyodide). 서버는 기록과 첫 정답 보상만.
-- Supabase 대시보드 → SQL Editor 에 이 파일 내용을 붙여 넣고 Run 하면 돼요. (여러 번 실행해도 괜찮아요)

create table if not exists public.py_solves (
  student_id uuid not null references public.profiles (id) on delete cascade,
  problem_id text not null,
  tries int not null default 0,
  solved_at timestamptz,
  code text,
  updated_at timestamptz not null default now(),
  primary key (student_id, problem_id)
);
alter table public.py_solves enable row level security;
