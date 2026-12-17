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
