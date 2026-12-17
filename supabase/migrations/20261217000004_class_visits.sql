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
