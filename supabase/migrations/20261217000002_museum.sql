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
